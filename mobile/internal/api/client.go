package api

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"
)

// APIError represents an HTTP non-2xx response from the backend.
type APIError struct {
	StatusCode int
	Message    string
}

func (e *APIError) Error() string {
	return e.Message
}

// IsAuthRejectedError reports whether the backend explicitly rejected the
// session token (401 Unauthorized or 403 Forbidden).
func IsAuthRejectedError(err error) bool {
	var apiErr *APIError
	if errors.As(err, &apiErr) {
		return apiErr.StatusCode == http.StatusUnauthorized || apiErr.StatusCode == http.StatusForbidden
	}
	return false
}

// Client communicates with the CampusHive FastAPI backend using Bearer tokens.
type Client struct {
	mu      sync.RWMutex
	baseURL string
	token   string
	http    *http.Client
}

type dnsCacheEntry struct {
	ips       []string
	expiresAt time.Time
}

var (
	fallbackDNSMu    sync.RWMutex
	fallbackDNSCache = make(map[string]dnsCacheEntry)
	publicDNSServers = []string{"1.1.1.1:53", "8.8.8.8:53", "9.9.9.9:53"}
)

func resolveViaPublicDNS(ctx context.Context, host string) ([]string, error) {
	fallbackDNSMu.RLock()
	if ent, ok := fallbackDNSCache[host]; ok && time.Now().Before(ent.expiresAt) && len(ent.ips) > 0 {
		ips := append([]string(nil), ent.ips...)
		fallbackDNSMu.RUnlock()
		return ips, nil
	}
	fallbackDNSMu.RUnlock()

	var lastErr error
	for _, dnsAddr := range publicDNSServers {
		server := dnsAddr
		r := &net.Resolver{
			PreferGo: true,
			Dial: func(dCtx context.Context, network, _ string) (net.Conn, error) {
				d := net.Dialer{Timeout: 4 * time.Second}
				return d.DialContext(dCtx, "udp", server)
			},
		}
		ips, err := r.LookupHost(ctx, host)
		if err == nil && len(ips) > 0 {
			fallbackDNSMu.Lock()
			fallbackDNSCache[host] = dnsCacheEntry{ips: ips, expiresAt: time.Now().Add(5 * time.Minute)}
			fallbackDNSMu.Unlock()
			return ips, nil
		}
		lastErr = err
	}
	if lastErr == nil {
		lastErr = fmt.Errorf("no addresses found for %s", host)
	}
	return nil, lastErr
}

// NewHTTPClient returns an *http.Client that falls back to public DNS servers
// (1.1.1.1 / 8.8.8.8 / 9.9.9.9) when Android's system DNS lookup fails.
func NewHTTPClient(timeout time.Duration) *http.Client {
	baseDialer := &net.Dialer{
		Timeout:   15 * time.Second,
		KeepAlive: 30 * time.Second,
	}
	tr := &http.Transport{
		Proxy:                 http.ProxyFromEnvironment,
		MaxIdleConns:          32,
		IdleConnTimeout:       90 * time.Second,
		TLSHandshakeTimeout:   15 * time.Second,
		ExpectContinueTimeout: 1 * time.Second,
		DialContext: func(ctx context.Context, network, addr string) (net.Conn, error) {
			conn, err := baseDialer.DialContext(ctx, network, addr)
			if err == nil {
				return conn, nil
			}
			host, port, splitErr := net.SplitHostPort(addr)
			if splitErr != nil || net.ParseIP(host) != nil {
				return nil, err
			}
			var dnsErr *net.DNSError
			if !errors.As(err, &dnsErr) && !strings.Contains(err.Error(), "no such host") {
				return nil, err
			}
			ips, rErr := resolveViaPublicDNS(ctx, host)
			if rErr != nil {
				return nil, err
			}
			for _, ip := range ips {
				if c, dErr := baseDialer.DialContext(ctx, network, net.JoinHostPort(ip, port)); dErr == nil {
					return c, nil
				}
			}
			return nil, err
		},
	}
	return &http.Client{
		Timeout:   timeout,
		Transport: tr,
	}
}

// NewClient creates a new FastAPI client with the given base URL and optional session token.
func NewClient(baseURL, token string) *Client {
	return &Client{
		baseURL: strings.TrimRight(strings.TrimSpace(baseURL), "/"),
		token:   strings.TrimSpace(token),
		http:    NewHTTPClient(60 * time.Second),
	}
}

// SetBaseURL updates the backend base URL.
func (c *Client) SetBaseURL(baseURL string) {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.baseURL = strings.TrimRight(strings.TrimSpace(baseURL), "/")
}

// BaseURL returns the configured backend base URL.
func (c *Client) BaseURL() string {
	c.mu.RLock()
	defer c.mu.RUnlock()
	return c.baseURL
}

// SetToken updates the Bearer session token.
func (c *Client) SetToken(token string) {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.token = strings.TrimSpace(token)
}

// Token returns the current Bearer session token.
func (c *Client) Token() string {
	c.mu.RLock()
	defer c.mu.RUnlock()
	return c.token
}

func (c *Client) doJSON(method, path string, body any, out any) error {
	c.mu.RLock()
	base := c.baseURL
	tok := c.token
	c.mu.RUnlock()

	if base == "" {
		return errors.New("backend URL is not configured")
	}

	var reqBody io.Reader
	if body != nil {
		raw, err := json.Marshal(body)
		if err != nil {
			return err
		}
		reqBody = bytes.NewReader(raw)
	}

	req, err := http.NewRequest(method, base+path, reqBody)
	if err != nil {
		return err
	}
	req.Header.Set("Accept", "application/json")
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if tok != "" {
		req.Header.Set("Authorization", "Bearer "+tok)
	}

	resp, err := c.http.Do(req)
	if err != nil {
		return fmt.Errorf("network error: %w", err)
	}
	defer resp.Body.Close()

	raw, err := io.ReadAll(io.LimitReader(resp.Body, 4<<20))
	if err != nil {
		return err
	}

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		var errPayload struct {
			Detail any `json:"detail"`
		}
		if json.Unmarshal(raw, &errPayload) == nil && errPayload.Detail != nil {
			return &APIError{StatusCode: resp.StatusCode, Message: fmt.Sprintf("%v", errPayload.Detail)}
		}
		msg := strings.TrimSpace(string(raw))
		if msg == "" {
			msg = http.StatusText(resp.StatusCode)
		}
		return &APIError{StatusCode: resp.StatusCode, Message: fmt.Sprintf("HTTP %d: %s", resp.StatusCode, msg)}
	}

	if out != nil && len(raw) > 0 {
		if err := json.Unmarshal(raw, out); err != nil {
			return fmt.Errorf("invalid server response: %w", err)
		}
	}
	return nil
}

func (c *Client) Health() (*HealthResponse, error) {
	var res HealthResponse
	err := c.doJSON(http.MethodGet, "/api/health", nil, &res)
	return &res, err
}

func (c *Client) Me() (*AuthUser, error) {
	var res struct {
		User *AuthUser `json:"user"`
	}
	if err := c.doJSON(http.MethodGet, "/api/auth/me", nil, &res); err != nil {
		return nil, err
	}
	return res.User, nil
}

func (c *Client) Logout() error {
	return c.doJSON(http.MethodPost, "/api/auth/logout", nil, nil)
}

func (c *Client) GetSaved() (*SavedResponse, error) {
	var res SavedResponse
	if err := c.doJSON(http.MethodGet, "/api/saved", nil, &res); err != nil {
		return nil, err
	}
	return &res, nil
}

func (c *Client) PutSaved(slugs []string, bookmarks []SavedBookmark) (*SavedResponse, error) {
	if slugs == nil {
		slugs = []string{}
	}
	if bookmarks == nil {
		bookmarks = []SavedBookmark{}
	}
	payload := struct {
		SavedSlugs     []string        `json:"savedSlugs"`
		SavedBookmarks []SavedBookmark `json:"savedBookmarks"`
	}{
		SavedSlugs:     slugs,
		SavedBookmarks: bookmarks,
	}
	var res SavedResponse
	if err := c.doJSON(http.MethodPut, "/api/saved", payload, &res); err != nil {
		return nil, err
	}
	return &res, nil
}

func (c *Client) GetCurrentUserRecord() (*UserRecord, error) {
	var res struct {
		User *UserRecord `json:"user"`
	}
	if err := c.doJSON(http.MethodGet, "/api/users?me=1", nil, &res); err != nil {
		return nil, err
	}
	return res.User, nil
}

func (c *Client) ListUsers() ([]UserRecord, error) {
	var res struct {
		Users []UserRecord `json:"users"`
	}
	if err := c.doJSON(http.MethodGet, "/api/users", nil, &res); err != nil {
		return nil, err
	}
	return res.Users, nil
}

func (c *Client) GetDailyActive(days int) (*DailyActiveResponse, error) {
	var res DailyActiveResponse
	path := fmt.Sprintf("/api/admin/daily-active?days=%d", days)
	if err := c.doJSON(http.MethodGet, path, nil, &res); err != nil {
		return nil, err
	}
	return &res, nil
}

func (c *Client) GetDailyActiveRange(start, end string) (*DailyActiveResponse, error) {
	var res DailyActiveResponse
	path := fmt.Sprintf("/api/admin/daily-active?start=%s&end=%s", start, end)
	if err := c.doJSON(http.MethodGet, path, nil, &res); err != nil {
		return nil, err
	}
	return &res, nil
}

func (c *Client) VerifyStudent(req VerifyRequest) (*UserRecord, error) {
	var res struct {
		User *UserRecord `json:"user"`
	}
	if err := c.doJSON(http.MethodPost, "/api/users", req, &res); err != nil {
		return nil, err
	}
	return res.User, nil
}

// UpdateRollNumber saves the user's college name and university roll number and returns the updated user record.
func (c *Client) UpdateRollNumber(college, rollNumber string) (*UserRecord, error) {
	var res struct {
		User *UserRecord `json:"user"`
	}
	payload := map[string]string{"college": college, "rollNumber": rollNumber}
	if err := c.doJSON(http.MethodPost, "/api/users/roll-number", payload, &res); err != nil {
		return nil, err
	}
	return res.User, nil
}

// UpdateAvatar updates the signed-in user's profile picture (data URL or https URL).
func (c *Client) UpdateAvatar(imageURL string) (string, error) {
	var res struct {
		Image string `json:"image"`
	}
	payload := map[string]string{"image": imageURL}
	if err := c.doJSON(http.MethodPost, "/api/users/avatar", payload, &res); err != nil {
		return "", err
	}
	return res.Image, nil
}

func (c *Client) UpdateUserStatus(id, status string) (*UserRecord, error) {
	var res struct {
		User *UserRecord `json:"user"`
	}
	payload := map[string]string{"id": id, "verificationStatus": status}
	if err := c.doJSON(http.MethodPatch, "/api/users", payload, &res); err != nil {
		return nil, err
	}
	return res.User, nil
}

func (c *Client) DeleteUser(id string) error {
	return c.doJSON(http.MethodDelete, "/api/users?id="+url.QueryEscape(id), nil, nil)
}

func (c *Client) Heartbeat(seconds int) error {
	return c.doJSON(http.MethodPost, "/api/users/heartbeat", map[string]int{"seconds": seconds}, nil)
}

func (c *Client) SubmitFeedback(category, platform, message string) error {
	return c.doJSON(http.MethodPost, "/api/feedback", map[string]string{
		"category": category,
		"platform": platform,
		"message":  message,
	}, nil)
}

func (c *Client) ListSubmissions() ([]Submission, error) {
	var res struct {
		Submissions []Submission `json:"submissions"`
	}
	if err := c.doJSON(http.MethodGet, "/api/submissions", nil, &res); err != nil {
		return nil, err
	}
	return res.Submissions, nil
}

func (c *Client) CreateSubmission(req CreateSubmissionRequest) (*Submission, error) {
	var res struct {
		Submission *Submission `json:"submission"`
	}
	if err := c.doJSON(http.MethodPost, "/api/submissions", req, &res); err != nil {
		return nil, err
	}
	return res.Submission, nil
}

func (c *Client) UpdateSubmissionStatus(id, status string) (*Submission, error) {
	var res struct {
		Submission *Submission `json:"submission"`
	}
	payload := map[string]string{"id": id, "status": status}
	if err := c.doJSON(http.MethodPatch, "/api/submissions", payload, &res); err != nil {
		return nil, err
	}
	return res.Submission, nil
}

func (c *Client) DeleteSubmission(id string) error {
	return c.doJSON(http.MethodDelete, "/api/submissions?id="+url.QueryEscape(id), nil, nil)
}

type ResourceReview struct {
	ID           string `json:"id"`
	ResourceSlug string `json:"resourceSlug"`
	UserEmail    string `json:"userEmail"`
	UserName     string `json:"userName"`
	Rating       int    `json:"rating"`
	Comment      string `json:"comment"`
	CreatedAt    string `json:"createdAt"`
}

func (c *Client) ListReviews(slug string) ([]ResourceReview, error) {
	var res struct {
		Reviews []ResourceReview `json:"reviews"`
	}
	if err := c.doJSON(http.MethodGet, "/api/reviews?slug="+url.QueryEscape(slug), nil, &res); err != nil {
		return nil, err
	}
	return res.Reviews, nil
}

func (c *Client) CreateReview(slug string, rating int, comment string) (*ResourceReview, error) {
	var res struct {
		Review *ResourceReview `json:"review"`
	}
	payload := map[string]any{
		"slug":    slug,
		"rating":  rating,
		"comment": comment,
	}
	if err := c.doJSON(http.MethodPost, "/api/reviews", payload, &res); err != nil {
		return nil, err
	}
	return res.Review, nil
}

func (c *Client) DeleteReview(id string) error {
	return c.doJSON(http.MethodDelete, "/api/reviews?id="+url.QueryEscape(id), nil, nil)
}

func (c *Client) ListPyqs() (*PyqsResponse, error) {
	var res PyqsResponse
	err := c.doJSON(http.MethodGet, "/api/pyqs", nil, &res)
	return &res, err
}

func (c *Client) SyncPyqs() (*SyncPyqsResponse, error) {
	var res SyncPyqsResponse
	err := c.doJSON(http.MethodPost, "/api/pyqs", map[string]string{"action": "sync"}, &res)
	return &res, err
}

func (c *Client) CreatePyq(req CreatePyqRequest) (*CreatePyqResponse, error) {
	var res CreatePyqResponse
	if err := c.doJSON(http.MethodPost, "/api/pyqs", req, &res); err != nil {
		return nil, err
	}
	return &res, nil
}

func (c *Client) ListIssues() (*IssuesResponse, error) {
	var res IssuesResponse
	err := c.doJSON(http.MethodGet, "/api/issues", nil, &res)
	return &res, err
}

func (c *Client) ListPrograms() (*ProgramsResponse, error) {
	var res ProgramsResponse
	err := c.doJSON(http.MethodGet, "/api/programs", nil, &res)
	return &res, err
}

func (c *Client) ListHackathons() (*HackathonsResponse, error) {
	var res HackathonsResponse
	err := c.doJSON(http.MethodGet, "/api/hackathons", nil, &res)
	return &res, err
}

func (c *Client) ListNews() (*NewsResponse, error) {
	var res NewsResponse
	err := c.doJSON(http.MethodGet, "/api/news", nil, &res)
	return &res, err
}

func (c *Client) SearchLibrary(q string) (*LibraryResponse, error) {
	var res LibraryResponse
	err := c.doJSON(http.MethodGet, "/api/library?q="+url.QueryEscape(strings.TrimSpace(q)), nil, &res)
	return &res, err
}

// SearchInternet queries keyless engineering/educational sources (Wikipedia, Hacker News, StackOverflow)
// in parallel so global search works everywhere on mobile.
func (c *Client) SearchInternet(q string) []ExternalSearchItem {
	q = strings.TrimSpace(q)
	if len(q) < 2 {
		return nil
	}
	var (
		wg  sync.WaitGroup
		mu  sync.Mutex
		out []ExternalSearchItem
	)
	cl := &http.Client{Timeout: 6 * time.Second}

	// 1. Wikipedia Opensearch
	wg.Add(1)
	go func() {
		defer wg.Done()
		u := "https://en.wikipedia.org/w/api.php?action=opensearch&limit=4&namespace=0&format=json&search=" + url.QueryEscape(q)
		req, err := http.NewRequest(http.MethodGet, u, nil)
		if err != nil {
			return
		}
		req.Header.Set("User-Agent", "CampusHive-Android/1.0")
		resp, err := cl.Do(req)
		if err != nil || resp.StatusCode != 200 {
			return
		}
		defer resp.Body.Close()
		var raw []json.RawMessage
		if err := json.NewDecoder(resp.Body).Decode(&raw); err != nil || len(raw) < 4 {
			return
		}
		var titles, descs, urls []string
		_ = json.Unmarshal(raw[1], &titles)
		_ = json.Unmarshal(raw[2], &descs)
		_ = json.Unmarshal(raw[3], &urls)
		mu.Lock()
		for i := range titles {
			if i >= len(urls) {
				break
			}
			sub := "Wikipedia Reference"
			if i < len(descs) && strings.TrimSpace(descs[i]) != "" {
				sub = descs[i]
			}
			out = append(out, ExternalSearchItem{
				ID:       "wiki-" + titles[i],
				Title:    titles[i],
				Subtitle: sub,
				URL:      urls[i],
				Source:   "Wikipedia",
			})
		}
		mu.Unlock()
	}()

	// 2. Hacker News Algolia
	wg.Add(1)
	go func() {
		defer wg.Done()
		u := "https://hn.algolia.com/api/v1/search?tags=story&hitsPerPage=4&query=" + url.QueryEscape(q)
		resp, err := cl.Get(u)
		if err != nil || resp.StatusCode != 200 {
			return
		}
		defer resp.Body.Close()
		var data struct {
			Hits []struct {
				ObjectID string `json:"objectID"`
				Title    string `json:"title"`
				URL      string `json:"url"`
				Points   int    `json:"points"`
			} `json:"hits"`
		}
		if err := json.NewDecoder(resp.Body).Decode(&data); err != nil {
			return
		}
		mu.Lock()
		for _, h := range data.Hits {
			if h.Title == "" || h.URL == "" {
				continue
			}
			out = append(out, ExternalSearchItem{
				ID:       "hn-" + h.ObjectID,
				Title:    h.Title,
				Subtitle: fmt.Sprintf("Hacker News · %d pts", h.Points),
				URL:      h.URL,
				Source:   "HN",
			})
		}
		mu.Unlock()
	}()

	// 3. StackOverflow
	wg.Add(1)
	go func() {
		defer wg.Done()
		u := "https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&site=stackoverflow&pagesize=4&q=" + url.QueryEscape(q)
		resp, err := cl.Get(u)
		if err != nil || resp.StatusCode != 200 {
			return
		}
		defer resp.Body.Close()
		var data struct {
			Items []struct {
				QuestionID int    `json:"question_id"`
				Title      string `json:"title"`
				Link       string `json:"link"`
				Score      int    `json:"score"`
			} `json:"items"`
		}
		if err := json.NewDecoder(resp.Body).Decode(&data); err != nil {
			return
		}
		mu.Lock()
		for _, it := range data.Items {
			if it.Title == "" || it.Link == "" {
				continue
			}
			out = append(out, ExternalSearchItem{
				ID:       fmt.Sprintf("so-%d", it.QuestionID),
				Title:    it.Title,
				Subtitle: fmt.Sprintf("StackOverflow · %d votes", it.Score),
				URL:      it.Link,
				Source:   "StackOverflow",
			})
		}
		mu.Unlock()
	}()

	wg.Wait()
	return out
}
