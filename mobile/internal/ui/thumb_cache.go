package ui

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"image"
	_ "image/gif"
	"image/jpeg"
	_ "image/png"
	_ "golang.org/x/image/webp"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"campushive/mobile/internal/assets"
	"gioui.org/app"
	"gioui.org/f32"
	"gioui.org/layout"
	"gioui.org/op"
	"gioui.org/op/clip"
	"gioui.org/op/paint"
	"gioui.org/unit"
)

const (
	thumbCacheMaxEntries = 240
	thumbMaxDecodeW      = 320
	thumbMaxDecodeH      = 240
)

type thumbEntry struct {
	op     paint.ImageOp
	ok     bool
	loaded bool
}

type ThumbCache struct {
	mu          sync.Mutex
	entries     map[string]*thumbEntry
	client      *http.Client
	sem         chan struct{}
	diskDir     string
	notifyTimer *time.Timer
	onLoad      func()
}

func NewThumbCache(onLoad func()) *ThumbCache {
	dir, err := app.DataDir()
	if err != nil || dir == "" {
		dir = os.TempDir()
	}
	diskDir := filepath.Join(dir, "campushive", "thumbs")
	_ = os.MkdirAll(diskDir, 0o755)
	return &ThumbCache{
		entries: make(map[string]*thumbEntry),
		client:  &http.Client{Timeout: 8 * time.Second},
		sem:     make(chan struct{}, 4),
		diskDir: diskDir,
		onLoad:  onLoad,
	}
}

func (tc *ThumbCache) scheduleNotify() {
	if tc.onLoad == nil {
		return
	}
	tc.mu.Lock()
	if tc.notifyTimer != nil {
		tc.mu.Unlock()
		return
	}
	tc.notifyTimer = time.AfterFunc(75*time.Millisecond, func() {
		tc.mu.Lock()
		tc.notifyTimer = nil
		tc.mu.Unlock()
		tc.onLoad()
	})
	tc.mu.Unlock()
}

func (tc *ThumbCache) diskPath(remoteURL string) string {
	sum := sha256.Sum256([]byte(remoteURL))
	return filepath.Join(tc.diskDir, hex.EncodeToString(sum[:12])+".jpg")
}

func downscaleThumb(img image.Image, maxW, maxH int) image.Image {
	b := img.Bounds()
	w, h := b.Dx(), b.Dy()
	if w <= maxW && h <= maxH || w <= 0 || h <= 0 {
		return img
	}
	scale := float64(maxW) / float64(w)
	if sy := float64(maxH) / float64(h); sy < scale {
		scale = sy
	}
	nw := int(float64(w) * scale)
	nh := int(float64(h) * scale)
	if nw < 1 {
		nw = 1
	}
	if nh < 1 {
		nh = 1
	}
	dst := image.NewRGBA(image.Rect(0, 0, nw, nh))
	for y := 0; y < nh; y++ {
		sy := b.Min.Y + y*h/nh
		for x := 0; x < nw; x++ {
			sx := b.Min.X + x*w/nw
			dst.Set(x, y, img.At(sx, sy))
		}
	}
	return dst
}

func (tc *ThumbCache) putLocked(cacheKey string, ent *thumbEntry) {
	if len(tc.entries) >= thumbCacheMaxEntries {
		tc.entries = make(map[string]*thumbEntry)
	}
	tc.entries[cacheKey] = ent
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

	// Decode embedded local asset asynchronously so scrolling never stalls the UI thread.
	if key != "" {
		if raw, found := assets.GetThumb(key); found {
			tc.putLocked(cacheKey, &thumbEntry{loaded: false})
			tc.mu.Unlock()
			go tc.decodeLocal(cacheKey, raw)
			return paint.ImageOp{}, false
		}
	}

	// If remote URL provided, mark pending and fetch asynchronously.
	if strings.HasPrefix(remoteURL, "http://") || strings.HasPrefix(remoteURL, "https://") {
		tc.putLocked(cacheKey, &thumbEntry{loaded: false})
		tc.mu.Unlock()
		go tc.fetchRemote(cacheKey, remoteURL)
		return paint.ImageOp{}, false
	}

	tc.putLocked(cacheKey, &thumbEntry{loaded: true, ok: false})
	tc.mu.Unlock()
	return paint.ImageOp{}, false
}

func (tc *ThumbCache) decodeLocal(cacheKey string, raw []byte) {
	tc.sem <- struct{}{}
	defer func() { <-tc.sem }()

	img, _, err := image.Decode(bytes.NewReader(raw))
	if err != nil {
		tc.mu.Lock()
		tc.putLocked(cacheKey, &thumbEntry{loaded: true, ok: false})
		tc.mu.Unlock()
		return
	}
	imgOp := paint.NewImageOp(downscaleThumb(img, thumbMaxDecodeW, thumbMaxDecodeH))
	tc.mu.Lock()
	tc.putLocked(cacheKey, &thumbEntry{op: imgOp, ok: true, loaded: true})
	tc.mu.Unlock()
	tc.scheduleNotify()
}

func (tc *ThumbCache) fetchRemote(cacheKey, remoteURL string) {
	tc.sem <- struct{}{}
	defer func() { <-tc.sem }()

	// Fast path: check disk cache first to avoid network fetch on future launches.
	dp := tc.diskPath(remoteURL)
	if raw, err := os.ReadFile(dp); err == nil && len(raw) > 0 {
		if img, _, derr := image.Decode(bytes.NewReader(raw)); derr == nil {
			imgOp := paint.NewImageOp(img)
			tc.mu.Lock()
			tc.putLocked(cacheKey, &thumbEntry{op: imgOp, ok: true, loaded: true})
			tc.mu.Unlock()
			tc.scheduleNotify()
			return
		}
	}

	req, err := http.NewRequest(http.MethodGet, remoteURL, nil)
	if err != nil {
		return
	}
	req.Header.Set("User-Agent", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
	req.Header.Set("Accept", "image/webp,image/png,image/jpeg,image/gif,*/*;q=0.8")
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
	scaled := downscaleThumb(img, thumbMaxDecodeW, thumbMaxDecodeH)
	if f, cerr := os.Create(dp); cerr == nil {
		_ = jpeg.Encode(f, scaled, &jpeg.Options{Quality: 82})
		_ = f.Close()
	}
	imgOp := paint.NewImageOp(scaled)
	tc.mu.Lock()
	tc.putLocked(cacheKey, &thumbEntry{op: imgOp, ok: true, loaded: true})
	tc.mu.Unlock()
	tc.scheduleNotify()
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
