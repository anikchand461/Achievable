package auth

import (
	"context"
	"fmt"
	"net"
	"net/http"
	"net/url"
	"strings"
	"time"

	"campushive/mobile/internal/platform"
)

// StartGoogleOAuth launches a temporary loopback HTTP server on 127.0.0.1:0,
// opens the system browser to the FastAPI /api/auth/google endpoint with
// mobile_redirect, and delivers the resulting session token or error via the
// returned channel.
func StartGoogleOAuth(ctx context.Context, backendURL string) (<-chan string, <-chan error) {
	tokenCh := make(chan string, 1)
	errCh := make(chan error, 1)

	go func() {
		ln, err := net.Listen("tcp", "127.0.0.1:0")
		if err != nil {
			errCh <- fmt.Errorf("could not start local auth listener: %w", err)
			return
		}
		defer ln.Close()

		addr := ln.Addr().(*net.TCPAddr)
		callbackURL := fmt.Sprintf("http://127.0.0.1:%d/callback", addr.Port)

		done := make(chan struct{})
		mux := http.NewServeMux()
		mux.HandleFunc("/callback", func(w http.ResponseWriter, r *http.Request) {
			q := r.URL.Query()
			if errMsg := q.Get("error"); errMsg != "" {
				w.Header().Set("Content-Type", "text/html; charset=utf-8")
				_, _ = fmt.Fprintf(w, "<html><body style='font-family:sans-serif;background:#09090b;color:#fafafa;padding:40px;text-align:center'><h2>Sign-in failed</h2><p>%s</p><p>You can return to CampusHive.</p></body></html>", errMsg)
				select {
				case errCh <- fmt.Errorf("OAuth error: %s", errMsg):
				default:
				}
				close(done)
				return
			}
			tok := strings.TrimSpace(q.Get("token"))
			if tok == "" {
				w.Header().Set("Content-Type", "text/html; charset=utf-8")
				_, _ = fmt.Fprint(w, "<html><body style='font-family:sans-serif;background:#09090b;color:#fafafa;padding:40px;text-align:center'><h2>Missing token</h2><p>Please try signing in again.</p></body></html>")
				select {
				case errCh <- fmt.Errorf("missing session token in callback"):
				default:
				}
				close(done)
				return
			}

			w.Header().Set("Content-Type", "text/html; charset=utf-8")
			_, _ = fmt.Fprint(w, "<html><body style='font-family:sans-serif;background:#09090b;color:#fafafa;padding:40px;text-align:center'><h2>Signed in to CampusHive!</h2><p>You can now switch back to the CampusHive app.</p></body></html>")
			select {
			case tokenCh <- tok:
			default:
			}
			close(done)
		})

		srv := &http.Server{Handler: mux}
		go func() { _ = srv.Serve(ln) }()
		defer func() {
			shutCtx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
			defer cancel()
			_ = srv.Shutdown(shutCtx)
		}()

		authURL := strings.TrimRight(backendURL, "/") + "/api/auth/google?mobile_redirect=" + url.QueryEscape(callbackURL)
		if err := platform.OpenURL(authURL); err != nil {
			errCh <- fmt.Errorf("could not open browser: %w", err)
			return
		}

		select {
		case <-done:
		case <-ctx.Done():
			errCh <- ctx.Err()
		case <-time.After(3 * time.Minute):
			errCh <- fmt.Errorf("sign-in timed out")
		}
	}()

	return tokenCh, errCh
}
