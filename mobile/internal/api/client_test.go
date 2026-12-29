package api

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestClientBearerAndEndpoints(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch r.URL.Path {
		case "/api/health":
			_ = json.NewEncoder(w).Encode(HealthResponse{OK: true, GoogleAuthConfigured: true})
		case "/api/auth/me":
			if r.Header.Get("Authorization") != "Bearer test-tok" {
				w.WriteHeader(http.StatusUnauthorized)
				_ = json.NewEncoder(w).Encode(map[string]string{"detail": "missing bearer"})
				return
			}
			_ = json.NewEncoder(w).Encode(map[string]any{
				"user": AuthUser{Email: "student@hit.ac.in", Name: "Anik", VerificationStatus: "verified"},
			})
		case "/api/pyqs":
			_ = json.NewEncoder(w).Encode(PyqsResponse{
				Papers: []PyqPaper{{ID: "1", Code: "PCC-CSE301", Subject: "DSA", Branch: "CSE", Semester: 3}},
			})
		default:
			w.WriteHeader(http.StatusNotFound)
			_ = json.NewEncoder(w).Encode(map[string]string{"detail": "not found"})
		}
	}))
	defer srv.Close()

	c := NewClient(srv.URL, "test-tok")
	h, err := c.Health()
	if err != nil || !h.OK {
		t.Fatalf("Health failed: %v", err)
	}

	u, err := c.Me()
	if err != nil || u == nil || u.Email != "student@hit.ac.in" {
		t.Fatalf("Me failed: %+v err=%v", u, err)
	}

	pyqs, err := c.ListPyqs()
	if err != nil || len(pyqs.Papers) != 1 {
		t.Fatalf("ListPyqs failed: %v", err)
	}

	c.SetToken("wrong")
	if _, err := c.Me(); err == nil || err.Error() != "missing bearer" {
		t.Fatalf("expected FastAPI detail error, got %v", err)
	}
}

func TestResolveViaPublicDNS(t *testing.T) {
	fallbackDNSMu.Lock()
	fallbackDNSCache["cached.example.invalid"] = dnsCacheEntry{
		ips:       []string{"127.0.0.1"},
		expiresAt: time.Now().Add(time.Minute),
	}
	fallbackDNSMu.Unlock()

	ips, err := resolveViaPublicDNS(t.Context(), "cached.example.invalid")
	if err != nil || len(ips) != 1 || ips[0] != "127.0.0.1" {
		t.Fatalf("expected cached fallback IP, got %v err=%v", ips, err)
	}
}
