package ui

import (
	"bytes"
	"image"
	_ "image/jpeg"
	_ "image/png"
	"net/http"
	"strings"
	"sync"
	"time"

	"campushive/mobile/internal/assets"
	"gioui.org/f32"
	"gioui.org/layout"
	"gioui.org/op"
	"gioui.org/op/clip"
	"gioui.org/op/paint"
	"gioui.org/unit"
)

type thumbEntry struct {
	op     paint.ImageOp
	ok     bool
	loaded bool
}

type ThumbCache struct {
	mu      sync.Mutex
	entries map[string]*thumbEntry
	client  *http.Client
	onLoad  func()
}

func NewThumbCache(onLoad func()) *ThumbCache {
	return &ThumbCache{
		entries: make(map[string]*thumbEntry),
		client:  &http.Client{Timeout: 8 * time.Second},
		onLoad:  onLoad,
	}
}

func (tc *ThumbCache) Get(key, remoteURL string) (paint.ImageOp, bool) {
	cacheKey := key
	if cacheKey == "" {
		cacheKey = remoteURL
	}
	if cacheKey == "" {
		return paint.ImageOp{}, false
	}

	tc.mu.Lock()
	if ent, exists := tc.entries[cacheKey]; exists {
		tc.mu.Unlock()
		return ent.op, ent.ok
	}

	// Try embedded local asset synchronously (fast, zero network).
	if key != "" {
		if raw, found := assets.GetThumb(key); found {
			img, _, err := image.Decode(bytes.NewReader(raw))
			if err == nil {
				imgOp := paint.NewImageOp(img)
				tc.entries[cacheKey] = &thumbEntry{op: imgOp, ok: true, loaded: true}
				tc.mu.Unlock()
				return imgOp, true
			}
		}
	}

	// If remote URL provided, mark pending and fetch asynchronously.
	if strings.HasPrefix(remoteURL, "http://") || strings.HasPrefix(remoteURL, "https://") {
		tc.entries[cacheKey] = &thumbEntry{loaded: false}
		tc.mu.Unlock()
		go tc.fetchRemote(cacheKey, remoteURL)
		return paint.ImageOp{}, false
	}

	tc.entries[cacheKey] = &thumbEntry{loaded: true, ok: false}
	tc.mu.Unlock()
	return paint.ImageOp{}, false
}

func (tc *ThumbCache) fetchRemote(cacheKey, remoteURL string) {
	req, err := http.NewRequest(http.MethodGet, remoteURL, nil)
	if err != nil {
		return
	}
	req.Header.Set("User-Agent", "CampusHive-Android/1.0")
	resp, err := tc.client.Do(req)
	if err != nil {
		return
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return
	}
	img, _, err := image.Decode(resp.Body)
	if err != nil {
		return
	}
	imgOp := paint.NewImageOp(img)
	tc.mu.Lock()
	tc.entries[cacheKey] = &thumbEntry{op: imgOp, ok: true, loaded: true}
	tc.mu.Unlock()
	if tc.onLoad != nil {
		tc.onLoad()
	}
}

// DrawThumb renders a rounded thumbnail image (local embedded or remote) with aspect-fill scaling.
func DrawThumb(gtx layout.Context, th *Theme, key, remoteURL string, w, h, radius unit.Dp) layout.Dimensions {
	pxW := gtx.Dp(w)
	pxH := gtx.Dp(h)
	if pxW <= 0 || pxH <= 0 {
		return layout.Dimensions{}
	}
	size := image.Pt(pxW, pxH)
	rad := gtx.Dp(radius)

	defer clip.UniformRRect(image.Rectangle{Max: size}, rad).Push(gtx.Ops).Pop()
	paint.Fill(gtx.Ops, th.P.Surface2)

	if th.Thumbs != nil {
		if imgOp, ok := th.Thumbs.Get(key, remoteURL); ok {
			imgSize := imgOp.Size()
			if imgSize.X > 0 && imgSize.Y > 0 {
				sx := float32(pxW) / float32(imgSize.X)
				sy := float32(pxH) / float32(imgSize.Y)
				scale := sx
				if sy > scale {
					scale = sy
				}
				dx := (float32(pxW) - float32(imgSize.X)*scale) / 2
				dy := (float32(pxH) - float32(imgSize.Y)*scale) / 2
				tr := op.Affine(f32.Affine2D{}.Scale(f32.Pt(0, 0), f32.Pt(scale, scale)).Offset(f32.Pt(dx, dy))).Push(gtx.Ops)
				imgOp.Add(gtx.Ops)
				paint.PaintOp{}.Add(gtx.Ops)
				tr.Pop()
			}
		}
	}

	return layout.Dimensions{Size: size}
}
