package ui

import (
	"fmt"
	"html"
	"io"
	"net"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"
)

var (
	pdfSrvOnce sync.Once
	pdfSrvBase string
)

func ensureLocalPDFServer() string {
	pdfSrvOnce.Do(func() {
		ln, err := net.Listen("tcp", "127.0.0.1:0")
		if err != nil {
			return
		}
		pdfSrvBase = "http://" + ln.Addr().String()
		mux := http.NewServeMux()
		cl := &http.Client{Timeout: 60 * time.Second}

		allowed := func(p string) (string, bool) {
			clean := strings.TrimLeft(strings.TrimSpace(p), "/")
			if strings.Contains(clean, "..") || !strings.HasSuffix(strings.ToLower(clean), ".pdf") {
				return "", false
			}
			for _, pref := range []string{"Data_Science/", "cheatsheets/", "programming_language/", "questions/", "mechanical_engg/", "common/"} {
				if strings.HasPrefix(clean, pref) {
					return clean, true
				}
			}
			return "", false
		}

		mux.HandleFunc("/pdf", func(w http.ResponseWriter, r *http.Request) {
			clean, ok := allowed(r.URL.Query().Get("path"))
			if !ok {
				http.Error(w, "Invalid path", http.StatusBadRequest)
				return
			}
			parts := strings.Split(clean, "/")
			for i, seg := range parts {
				parts[i] = url.PathEscape(seg)
			}
			rawURL := "https://gitlab.com/anikchand461/books/-/raw/main/" + strings.Join(parts, "/")
			req, err := http.NewRequest(http.MethodGet, rawURL, nil)
			if err != nil {
				http.Error(w, err.Error(), http.StatusBadGateway)
				return
			}
			req.Header.Set("User-Agent", "CampusHive/1.0")
			resp, err := cl.Do(req)
			if err != nil || resp.StatusCode != http.StatusOK {
				if resp != nil {
					resp.Body.Close()
				}
				http.Error(w, "Could not fetch PDF", http.StatusBadGateway)
				return
			}
			defer resp.Body.Close()
			w.Header().Set("Content-Type", "application/pdf")
			w.Header().Set("Content-Disposition", "inline")
			w.Header().Set("Access-Control-Allow-Origin", "*")
			_, _ = io.Copy(w, resp.Body)
		})

		mux.HandleFunc("/viewer", func(w http.ResponseWriter, r *http.Request) {
			clean, ok := allowed(r.URL.Query().Get("path"))
			if !ok {
				http.Error(w, "Invalid path", http.StatusBadRequest)
				return
			}
			parts := strings.Split(clean, "/")
			title := html.EscapeString(strings.TrimSuffix(parts[len(parts)-1], ".pdf"))
			pdfURL := "/pdf?path=" + url.QueryEscape(clean)
			w.Header().Set("Content-Type", "text/html; charset=utf-8")
			fmt.Fprintf(w, `<!doctype html>
<html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=3"/>
<title>%s</title>
<style>
  body{margin:0;background:#0b1219;color:#ebf2f8;font-family:system-ui,-apple-system,sans-serif;}
  .bar{position:sticky;top:0;z-index:10;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;background:#162330;border-bottom:1px solid #30485e;}
  .title{font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .btn{background:#4598aa;color:#fff;text-decoration:none;padding:6px 12px;border-radius:999px;font-size:12px;font-weight:600;flex-shrink:0;}
  #status{text-align:center;padding:24px 16px;font-size:13px;color:#9db4c7;}
  #pages{display:flex;flex-direction:column;align-items:center;gap:12px;padding:12px 8px 40px;}
  canvas{max-width:100%%;height:auto;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,0.45);background:#fff;}
</style></head><body>
  <div class="bar"><div class="title">%s</div><a class="btn" href="%s" download>Download</a></div>
  <div id="status">Loading PDF pages...</div><div id="pages"></div>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
  <script>
    pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    const status=document.getElementById("status"),pagesEl=document.getElementById("pages");
    pdfjsLib.getDocument("%s").promise.then(async(pdf)=>{
      status.textContent=pdf.numPages+" pages";
      const dpr=Math.min(window.devicePixelRatio||1,2),maxR=Math.min(pdf.numPages,40);
      for(let i=1;i<=maxR;i++){
        const page=await pdf.getPage(i),vp1=page.getViewport({scale:1});
        const targetW=Math.min(window.innerWidth-16,860),vp=page.getViewport({scale:(targetW/vp1.width)*dpr});
        const c=document.createElement("canvas");c.width=vp.width;c.height=vp.height;c.style.width=targetW+"px";
        pagesEl.appendChild(c);await page.render({canvasContext:c.getContext("2d"),viewport:vp}).promise;
      }
      if(pdf.numPages>maxR){const m=document.createElement("div");m.style.cssText="padding:16px;font-size:12px;color:#9db4c7;";m.textContent="Showing first "+maxR+" of "+pdf.numPages+" pages. Tap Download above for full PDF.";pagesEl.appendChild(m);}
    }).catch((err)=>{status.textContent="Could not render inline ("+(err&&err.message?err.message:"error")+"). Tap Download above.";});
  </script></body></html>`, title, title, pdfURL, pdfURL)
		})

		go func() { _ = http.Serve(ln, mux) }()
	})
	return pdfSrvBase
}

// LocalBookViewerURL returns an in-app 127.0.0.1 PDF.js viewer URL for any GitLab contributor PDF.
func LocalBookViewerURL(filePath string) string {
	base := ensureLocalPDFServer()
	if base == "" {
		return ""
	}
	return base + "/viewer?path=" + url.QueryEscape(filePath) + "&fmt=html"
}
