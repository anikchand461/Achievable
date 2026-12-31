package api

// AuthUser represents the authenticated user returned by /api/auth/me.
type AuthUser struct {
	Email              string  `json:"email"`
	Name               string  `json:"name"`
	Image              *string `json:"image,omitempty"`
	IsOwner            bool    `json:"isOwner"`
	College            *string `json:"college,omitempty"`
	RollNumber         *string `json:"rollNumber,omitempty"`
	VerificationStatus string  `json:"verificationStatus"`
}

// HealthResponse represents /api/health.
type HealthResponse struct {
	OK                   bool `json:"ok"`
	GoogleAuthConfigured bool `json:"googleAuthConfigured"`
}

// UserRecord represents a full user row returned by /api/users.
type UserRecord struct {
	ID                 string  `json:"id"`
	Email              string  `json:"email"`
	Name               string  `json:"name"`
	Image              *string `json:"image,omitempty"`
	University         *string `json:"university,omitempty"`
	College            *string `json:"college,omitempty"`
	ProgramType        *string `json:"programType,omitempty"`
	Branch             *string `json:"branch,omitempty"`
	RollNumber         *string `json:"rollNumber,omitempty"`
	VerificationStatus string  `json:"verificationStatus"`
	LoginCount         int     `json:"loginCount"`
	FirstLoginAt       string  `json:"firstLoginAt"`
	LastLoginAt        string  `json:"lastLoginAt"`
	LastActiveAt       *string `json:"lastActiveAt,omitempty"`
	ActiveSeconds      int     `json:"activeSeconds"`
	IsProtected        bool    `json:"isProtected"`
}

// VerifyRequest is sent to POST /api/users for student roll-number check-in.
type VerifyRequest struct {
	University  string `json:"university"`
	College     string `json:"college"`
	ProgramType string `json:"programType"`
	Branch      string `json:"branch"`
	RollNumber  string `json:"rollNumber"`
}

// Submission represents a community resource submission.
type Submission struct {
	ID        string  `json:"id"`
	Title     string  `json:"title"`
	URL       string  `json:"url"`
	Shelf     string  `json:"shelf"`
	Type      string  `json:"type"`
	Pricing   string  `json:"pricing"`
	Note         *string `json:"note,omitempty"`
	ThumbnailURL *string `json:"thumbnailUrl,omitempty"`
	SubmittedBy  *string `json:"submittedBy,omitempty"`
	Status       string  `json:"status"`
	CreatedAt string  `json:"createdAt"`
}

// CreateSubmissionRequest is sent to POST /api/submissions.
type CreateSubmissionRequest struct {
	Title   string `json:"title"`
	URL     string `json:"url"`
	Shelf   string `json:"shelf"`
	Type    string `json:"type"`
	Pricing string `json:"pricing"`
	Note    string `json:"note"`
}

// PyqPaper represents a semester previous-year question paper.
type PyqPaper struct {
	ID          string `json:"id"`
	Code        string `json:"code"`
	Subject     string `json:"subject"`
	Branch      string `json:"branch"`
	Semester    int    `json:"semester"`
	Years       string `json:"years"`
	URL         string `json:"url"`
	College     string `json:"college,omitempty"`
	Status      string `json:"status,omitempty"`
	SubmittedBy string `json:"submittedBy,omitempty"`
	UpdatedAt   string `json:"updatedAt"`
}

// PyqsResponse represents GET /api/pyqs.
type PyqsResponse struct {
	Papers       []PyqPaper `json:"papers"`
	LastSyncedAt string     `json:"lastSyncedAt"`
}

// SyncPyqsResponse represents POST /api/pyqs with action="sync".
type SyncPyqsResponse struct {
	Synced       bool       `json:"synced"`
	HitReachable bool       `json:"hitReachable"`
	Added        int        `json:"added"`
	Count        int        `json:"count"`
	Papers       []PyqPaper `json:"papers"`
	CheckedAt    string     `json:"checkedAt"`
}

// CreatePyqRequest is sent to POST /api/pyqs for manual PYQ entry.
type CreatePyqRequest struct {
	Code     string `json:"code"`
	Subject  string `json:"subject"`
	URL      string `json:"url"`
	Branch   string `json:"branch"`
	Semester int    `json:"semester"`
	Years    string `json:"years"`
	College  string `json:"college,omitempty"`
}

// CreatePyqResponse represents POST /api/pyqs for manual PYQ entry.
type CreatePyqResponse struct {
	Paper         *PyqPaper `json:"paper"`
	PendingReview bool      `json:"pendingReview"`
}

// GitHubIssue represents a Good First Issue from GET /api/issues.
type GitHubIssue struct {
	ID     string   `json:"id"`
	Title  string   `json:"title"`
	Repo   string   `json:"repo"`
	URL    string   `json:"url"`
	Labels []string `json:"labels"`
}

// IssuesResponse represents GET /api/issues.
type IssuesResponse struct {
	Live   bool          `json:"live"`
	Issues []GitHubIssue `json:"issues"`
}

// Program represents an open-source mentorship/contribution program from GET /api/programs.
type Program struct {
	ID           string `json:"id"`
	Title        string `json:"title"`
	Organizer    string `json:"organizer"`
	Mode         string `json:"mode"`
	Status       string `json:"status"`
	Timeline     string `json:"timeline"`
	Stipend      string `json:"stipend"`
	Description  string `json:"description"`
	URL          string `json:"url"`
	ThumbnailURL string `json:"thumbnailUrl,omitempty"`
	Live         bool   `json:"live,omitempty"`
}

// ProgramsResponse represents GET /api/programs.
type ProgramsResponse struct {
	Live     bool      `json:"live"`
	Programs []Program `json:"programs"`
}

// Hackathon represents a live or curated hackathon.
type Hackathon struct {
	ID            string   `json:"id"`
	Title         string   `json:"title"`
	Organizer     string   `json:"organizer"`
	Location      string   `json:"location"`
	Region        string   `json:"region"`
	Mode          string   `json:"mode,omitempty"`
	DeadlineISO   string   `json:"deadlineIso"`
	DeadlineLabel string   `json:"deadlineLabel"`
	URL           string   `json:"url"`
	ThumbnailURL  string   `json:"thumbnailUrl,omitempty"`
	Tags          []string `json:"tags"`
	Source        string   `json:"source,omitempty"`
}

// HackathonsResponse represents GET /api/hackathons.
type HackathonsResponse struct {
	Live       bool        `json:"live"`
	Hackathons []Hackathon `json:"hackathons"`
	SyncedAt   string      `json:"syncedAt,omitempty"`
}

// NewsArticle represents a tech feed item from GET /api/news.
type NewsArticle struct {
	ID          string `json:"id"`
	Title       string `json:"title"`
	URL         string `json:"url"`
	Source      string `json:"source"`
	Author      string `json:"author,omitempty"`
	Points      int    `json:"points,omitempty"`
	Comments    int    `json:"comments,omitempty"`
	PublishedAt string `json:"publishedAt,omitempty"`
	Tag         string `json:"tag,omitempty"`
}

// NewsResponse represents GET /api/news.
type NewsResponse struct {
	Live     bool          `json:"live"`
	Articles []NewsArticle `json:"articles"`
	SyncedAt string        `json:"syncedAt,omitempty"`
}

// LibraryBook represents an open-access textbook from GET /api/library.
type LibraryBook struct {
	ID       string   `json:"id"`
	Title    string   `json:"title"`
	Authors  string   `json:"authors"`
	Year     string   `json:"year"`
	Source   string   `json:"source"`
	CoverURL string   `json:"coverUrl"`
	ReadURL  string   `json:"readUrl"`
	EmbedURL string   `json:"embedUrl"`
	Subjects []string `json:"subjects"`
}

// LibraryResponse represents GET /api/library.
type LibraryResponse struct {
	Query string        `json:"query"`
	Books []LibraryBook `json:"books"`
}

// ExternalSearchItem represents a live web/knowledge result for global search.
type ExternalSearchItem struct {
	ID        string
	Title     string
	Subtitle  string
	URL       string
	Source    string
	Thumbnail string
}

// SavedBookmark represents a saved PYQ, hackathon, or other non-resource item.
type SavedBookmark struct {
	Key      string `json:"key"`
	Kind     string `json:"kind"`
	Title    string `json:"title"`
	Subtitle string `json:"subtitle"`
	URL      string `json:"url"`
	Meta     string `json:"meta,omitempty"`
}

// SavedResponse represents GET/PUT /api/saved.
type SavedResponse struct {
	SavedSlugs     []string        `json:"savedSlugs"`
	SavedBookmarks []SavedBookmark `json:"savedBookmarks"`
	UpdatedAt      *string         `json:"updatedAt,omitempty"`
}

// DailyActivePoint represents one day in GET /api/admin/daily-active.
type DailyActivePoint struct {
	Day          string `json:"day"`
	Label        string `json:"label"`
	Count        int    `json:"count"`
	UsageSeconds int    `json:"usageSeconds"`
}

// DailyBreakdownItem represents a branch or college count in DailyActiveResponse.
type DailyBreakdownItem struct {
	Label string `json:"label"`
	Count int    `json:"count"`
}

// TopActiveUser represents a top engaged user in DailyActiveResponse.
type TopActiveUser struct {
	Name          string `json:"name"`
	Email         string `json:"email"`
	Branch        string `json:"branch"`
	LoginCount    int    `json:"loginCount"`
	ActiveSeconds int    `json:"activeSeconds"`
}

// DailyActiveResponse represents GET /api/admin/daily-active.
type DailyActiveResponse struct {
	Days               []DailyActivePoint   `json:"days"`
	TodayCount         int                  `json:"todayCount"`
	TodayUsageSeconds  int                  `json:"todayUsageSeconds"`
	TotalUsers         int                  `json:"totalUsers"`
	ActiveNow          int                  `json:"activeNow"`
	PeakCount          int                  `json:"peakCount"`
	WAU                int                  `json:"wau"`
	MAU                int                  `json:"mau"`
	NewToday           int                  `json:"newToday"`
	NewWeek            int                  `json:"newWeek"`
	TotalActiveSeconds int                  `json:"totalActiveSeconds"`
	AvgActiveSeconds   int                  `json:"avgActiveSeconds"`
	SavedUsersCount    int                  `json:"savedUsersCount"`
	Branches           []DailyBreakdownItem `json:"branches"`
	Colleges           []DailyBreakdownItem `json:"colleges"`
	TopUsers           []TopActiveUser      `json:"topUsers"`
	UpdatedAt          string               `json:"updatedAt"`
}
