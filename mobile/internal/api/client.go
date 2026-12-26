package api

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"
)

// Client communicates with the CampusHive FastAPI backend using Bearer tokens.
type Client struct {
	mu      sync.RWMutex
	baseURL string
	token   string
	http    *http.Client
}

// NewClient creates a new FastAPI client with the given base URL and optional session token.
func NewClient(baseURL, token string) *Client {
	return &Client{
		baseURL: strings.TrimRight(strings.TrimSpace(baseURL), "/"),
		token:   strings.TrimSpace(token),
		http:    &http.Client{Timeout: 60 * time.Second},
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
			return fmt.Errorf("%v", errPayload.Detail)
		}
		msg := strings.TrimSpace(string(raw))
		if msg == "" {
			msg = http.StatusText(resp.StatusCode)
		}
		return fmt.Errorf("HTTP %d: %s", resp.StatusCode, msg)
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

func (c *Client) VerifyStudent(req VerifyRequest) (*UserRecord, error) {
	var res struct {
		User *UserRecord `json:"user"`
	}
	if err := c.doJSON(http.MethodPost, "/api/users", req, &res); err != nil {
		return nil, err
	}
	return res.User, nil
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

func (c *Client) SubmitFeedback(category, message string) error {
	return c.doJSON(http.MethodPost, "/api/feedback", map[string]string{
		"category": category,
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

func (c *Client) CreatePyq(req CreatePyqRequest) (*PyqPaper, error) {
	var res struct {
		Paper *PyqPaper `json:"paper"`
	}
	if err := c.doJSON(http.MethodPost, "/api/pyqs", req, &res); err != nil {
		return nil, err
	}
	return res.Paper, nil
}

func (c *Client) ListIssues() (*IssuesResponse, error) {
	var res IssuesResponse
	err := c.doJSON(http.MethodGet, "/api/issues", nil, &res)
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
