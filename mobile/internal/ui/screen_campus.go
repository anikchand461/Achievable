package ui

import (
	"fmt"
	"image"
	"net/url"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"sync"

	"campushive/mobile/internal/api"
	"campushive/mobile/internal/data"
	"campushive/mobile/internal/platform"
	"campushive/mobile/internal/store"
	"gioui.org/font"
	"gioui.org/layout"
	"gioui.org/unit"
	"gioui.org/widget"
	"gioui.org/widget/material"
)

type CampusSub int

const (
	CampusPyqs CampusSub = iota
	CampusCgpa
	CampusPortals
)

type CampusScreen struct {
	app  *App
	list widget.List

	mu         sync.Mutex
	userRecord *api.UserRecord
	papers     []api.PyqPaper
	syncMsg    string
	loading    bool

	// Check-in form
	rollEd       widget.Editor
	verifyBranch string
	branchBtns   []widget.Clickable
	verifyBtn    widget.Clickable
	verifyErr    string

	// Sub-tabs
	sub          CampusSub
	subBtns      [3]widget.Clickable
	pyqScope      string // "all", "hit", "snu", "makaut"
	pyqScopeBtns  [4]widget.Clickable
	pyqBranch     string
	pyqSem        int
	pyqSearch     widget.Editor
	pyqBrBtns     []widget.Clickable
	pyqSemBtns    [9]widget.Clickable
	showScopeMenu bool
	showBrMenu    bool
	showSemMenu   bool
	scopeToggle   widget.Clickable
	brToggle      widget.Clickable
	semToggle     widget.Clickable
	syncBtn       widget.Clickable
	addToggle     widget.Clickable
	clearPyqBtn   widget.Clickable
	showAdd       bool

	addCodeEd        widget.Editor
	addSubjEd        widget.Editor
	addURLEd         widget.Editor
	addSem           int
	addSemManual     bool
	addSemBtns       [8]widget.Clickable
	addYearEd        widget.Editor
	addYearBtns      [4]widget.Clickable
	addYearCustom    bool
	addCollege       string
	showAddCollege   bool
	addCollegeToggle widget.Clickable
	addCollegeBtns   []widget.Clickable
	addCollegeEd     widget.Editor
	addBranches      map[string]bool
	customBranches   []string
	addBranchEd      widget.Editor
	addNewBranchBtn  widget.Clickable
	showAddBranch    bool
	addBranchToggle  widget.Clickable
	addBranchBtns    []widget.Clickable
	addCloseBtn      widget.Clickable
	addErr           string
	addSubmit        widget.Clickable

	paperBtns    []widget.Clickable
	pyqSaveBtns  []widget.Clickable
	pyqShareBtns []widget.Clickable
	linkBtns     []widget.Clickable

	// Cached filtered PYQs to avoid scanning 3,985 papers every frame
	pyqCacheKey      string
	pyqCachedPapers  []api.PyqPaper
	pyqCachedMatched int
	pyqCustomVer     int

	// CGPA calculator
	cgpaRows    []store.CgpaRow
	cgpaNameEds []*widget.Editor
	cgpaCredEds []*widget.Editor
	cgpaGrdBtns []widget.Clickable
	cgpaDelBtns []widget.Clickable
	cgpaAddBtn  widget.Clickable
}

var gradeOrder = []string{"O", "E", "A", "B", "C", "D", "F"}
var gradePoints = map[string]float64{"O": 10, "E": 9, "A": 8, "B": 7, "C": 6, "D": 5, "F": 2}

func NewCampusScreen(a *App) *CampusScreen {
	c := &CampusScreen{
		app:          a,
		list:         widget.List{List: layout.List{Axis: layout.Vertical}},
		rollEd:       widget.Editor{SingleLine: true},
		verifyBranch: "CSE",
		branchBtns:   make([]widget.Clickable, len(data.HitBranches)),
		papers:       a.store.Get().CachedPyqs,
		pyqScope:     "all",
		pyqBranch:    "All",
		pyqSearch:    widget.Editor{SingleLine: true},
		pyqBrBtns:    make([]widget.Clickable, len(data.HitBranches)+1),
		addCodeEd:     widget.Editor{SingleLine: true},
		addSubjEd:     widget.Editor{SingleLine: true},
		addURLEd:      widget.Editor{SingleLine: true},
		addSem:        5,
		addYearEd:     widget.Editor{SingleLine: true},
		addCollege:    "HIT Haldia",
		addCollegeEd:  widget.Editor{SingleLine: true},
		addBranches:   map[string]bool{"CSE": true},
		addBranchEd:   widget.Editor{SingleLine: true},
		addBranchBtns: make([]widget.Clickable, len(data.HitBranches)+1),
		linkBtns:      make([]widget.Clickable, len(data.HitPortals)),
	}
	c.addYearEd.SetText("2025-26")
	c.initCgpa(a.store.Get().CgpaRows)
	return c
}

func (c *CampusScreen) initCgpa(rows []store.CgpaRow) {
	c.cgpaRows = append([]store.CgpaRow(nil), rows...)
	c.cgpaNameEds = make([]*widget.Editor, len(rows))
	c.cgpaCredEds = make([]*widget.Editor, len(rows))
	c.cgpaGrdBtns = make([]widget.Clickable, len(rows))
	c.cgpaDelBtns = make([]widget.Clickable, len(rows))
	for i, r := range rows {
		ne := &widget.Editor{SingleLine: true}
		ne.SetText(r.Name)
		ce := &widget.Editor{SingleLine: true}
		ce.SetText(fmt.Sprintf("%g", r.Credits))
		c.cgpaNameEds[i] = ne
		c.cgpaCredEds[i] = ce
	}
}

func (c *CampusScreen) persistCgpa() {
	for i := range c.cgpaRows {
		c.cgpaRows[i].Name = c.cgpaNameEds[i].Text()
		if v, err := strconv.ParseFloat(strings.TrimSpace(c.cgpaCredEds[i].Text()), 64); err == nil && v >= 0 {
			c.cgpaRows[i].Credits = v
		}
	}
	c.app.store.SetCgpaRows(c.cgpaRows)
}

func (c *CampusScreen) LoadAll() {
	go func() {
		rec, err := c.app.client.GetCurrentUserRecord()
		if err == nil && rec != nil {
			c.mu.Lock()
			c.userRecord = rec
			if rec.Branch != nil && *rec.Branch != "" {
				c.verifyBranch = *rec.Branch
			}
			c.mu.Unlock()
		}
		res, err := c.app.client.ListPyqs()
		if err == nil && res != nil {
			c.mu.Lock()
			c.papers = res.Papers
			c.mu.Unlock()
			c.app.store.SetCachedPyqs(res.Papers)
		}
		c.app.Invalidate()
	}()
}

func (c *CampusScreen) submitVerify() {
	roll := strings.TrimSpace(c.rollEd.Text())
	c.mu.Lock()
	c.verifyErr = ""
	c.loading = true
	br := c.verifyBranch
	c.mu.Unlock()

	go func() {
		rec, err := c.app.client.VerifyStudent(api.VerifyRequest{
			University:  "MAKAUT",
			College:     "HIT Haldia",
			ProgramType: "B.Tech (MAKAUT)",
			Branch:      br,
			RollNumber:  roll,
		})
		c.mu.Lock()
		c.loading = false
		if err != nil {
			c.verifyErr = err.Error()
		} else {
			c.userRecord = rec
			c.app.Toast("PYQ Hub unlocked!")
		}
		c.mu.Unlock()
		c.app.Invalidate()
	}()
}

func (c *CampusScreen) syncPyqs() {
	c.mu.Lock()
	c.syncMsg = "Syncing hitcse.in..."
	c.mu.Unlock()
	go func() {
		res, err := c.app.client.SyncPyqs()
		c.mu.Lock()
		if err != nil {
			c.syncMsg = "Sync failed: " + err.Error()
		} else {
			c.papers = res.Papers
			c.syncMsg = fmt.Sprintf("Synced (%d papers, +%d new)", res.Count, res.Added)
			c.app.store.SetCachedPyqs(res.Papers)
		}
		c.mu.Unlock()
		c.app.Invalidate()
	}()
}

func (c *CampusScreen) collegeOptions() []string {
	seen := make(map[string]bool)
	opts := make([]string, 0, 6)
	push := func(name string) {
		trimmed := strings.TrimSpace(name)
		if trimmed == "" || strings.EqualFold(trimmed, "Other") {
			return
		}
		key := strings.ToLower(trimmed)
		if seen[key] {
			return
		}
		seen[key] = true
		opts = append(opts, trimmed)
	}
	push("HIT Haldia")
	push("Sister Nivedita University (SNU)")
	push("MAKAUT")
	for _, s := range c.app.store.Get().CustomPyqColleges {
		push(s)
	}
	c.mu.Lock()
	for _, p := range c.papers {
		push(p.College)
	}
	c.mu.Unlock()
	return opts
}

var pyqYearPattern = regexp.MustCompile(`^(?:19\d{2}|20\d{2})(?:\s*[-–]\s*(?:19\d{2}|20\d{2}))?$`)

func (c *CampusScreen) toggleAddBranch(br string) {
	if c.addBranches == nil {
		c.addBranches = map[string]bool{"CSE": true}
	}
	if br == "Common" {
		c.addBranches = map[string]bool{"Common": true}
		return
	}
	delete(c.addBranches, "Common")
	if c.addBranches[br] {
		if len(c.addBranches) > 1 {
			delete(c.addBranches, br)
		}
		return
	}
	c.addBranches[br] = true
}

func isSnuCollegeName(name string) bool {
	lower := strings.ToLower(name)
	return strings.Contains(lower, "sister nivedita") || strings.Contains(lower, "snu")
}

func (c *CampusScreen) activeFilterBranches() []string {
	if c.pyqScope == "snu" {
		return data.SnuBranches
	}
	return data.HitBranches
}

func (c *CampusScreen) addFormBranches() []string {
	col := strings.TrimSpace(c.addCollege)
	if col == "Other" {
		col = strings.TrimSpace(c.addCollegeEd.Text())
	}
	base := data.HitBranches
	if isSnuCollegeName(col) {
		base = data.SnuBranches
	}
	seen := make(map[string]bool, len(base)+len(c.customBranches)+1)
	out := make([]string, 0, len(base)+len(c.customBranches)+1)
	for _, b := range base {
		if !seen[b] {
			seen[b] = true
			out = append(out, b)
		}
	}
	for _, b := range c.customBranches {
		if b != "" && b != "Common" && !seen[b] {
			seen[b] = true
			out = append(out, b)
		}
	}
	out = append(out, "Common")
	return out
}

func (c *CampusScreen) selectedAddBranchString() string {
	if c.addBranches["Common"] {
		return "Common"
	}
	opts := c.addFormBranches()
	selected := make([]string, 0, len(c.addBranches))
	for _, br := range opts {
		if br == "Common" {
			continue
		}
		if c.addBranches[br] {
			selected = append(selected, br)
		}
	}
	if len(selected) == 0 {
		return "CSE"
	}
	return strings.Join(selected, ", ")
}

func branchMatchesFilter(paperBranch, selected string) bool {
	if selected == "All" {
		return true
	}
	for _, part := range strings.Split(paperBranch, ",") {
		tok := strings.TrimSpace(part)
		if tok == "Common" || tok == selected {
			return true
		}
	}
	return false
}

var addYearPresets = [4]string{"2025-26", "2024-25", "2023-24", "Other"}
var codeSemRegex = regexp.MustCompile(`(?i)(?:^|[-_\s])(?:[A-Z]{2,4}[-_]?)?([1-8])0\d`)

func (c *CampusScreen) openAddSheet() {
	c.showAdd = true
	c.showAddCollege = false
	c.showAddBranch = false
	c.addErr = ""
	c.addSemManual = false

	switch c.pyqScope {
	case "snu":
		c.addCollege = "Sister Nivedita University (SNU)"
	case "makaut":
		c.addCollege = "MAKAUT"
	case "hit":
		c.addCollege = "HIT Haldia"
	default:
		c.mu.Lock()
		rec := c.userRecord
		c.mu.Unlock()
		if rec != nil && rec.College != nil && strings.TrimSpace(*rec.College) != "" {
			c.addCollege = strings.TrimSpace(*rec.College)
		} else {
			c.addCollege = "HIT Haldia"
		}
	}

	if c.pyqBranch != "" && c.pyqBranch != "All" {
		c.addBranches = map[string]bool{c.pyqBranch: true}
	} else {
		c.mu.Lock()
		rec := c.userRecord
		c.mu.Unlock()
		if rec != nil && rec.Branch != nil && strings.TrimSpace(*rec.Branch) != "" {
			c.addBranches = map[string]bool{strings.TrimSpace(*rec.Branch): true}
		}
	}

	if c.pyqSem >= 1 && c.pyqSem <= 8 {
		c.addSem = c.pyqSem
		c.addSemManual = true
	} else if c.addSem < 1 || c.addSem > 8 {
		c.addSem = 5
	}

	if strings.TrimSpace(c.addYearEd.Text()) == "" {
		c.addYearEd.SetText("2025-26")
		c.addYearCustom = false
	}
}

func (c *CampusScreen) addPyq() {
	c.mu.Lock()
	c.addErr = ""
	c.mu.Unlock()

	setErr := func(msg string) {
		c.mu.Lock()
		c.addErr = msg
		c.mu.Unlock()
		c.app.Toast(msg)
	}

	college := strings.TrimSpace(c.addCollege)
	if college == "Other" {
		college = strings.TrimSpace(c.addCollegeEd.Text())
	}
	if len([]rune(college)) < 2 {
		setErr("Please enter a valid college / university name.")
		return
	}

	br := c.selectedAddBranchString()
	if br == "" {
		setErr("Please select at least one branch.")
		return
	}

	code := strings.TrimSpace(c.addCodeEd.Text())
	if len([]rune(code)) < 2 || len([]rune(code)) > 30 {
		setErr("Invalid paper code: enter 2–30 characters (e.g. PCC-CS501).")
		return
	}

	subj := strings.TrimSpace(c.addSubjEd.Text())
	if len([]rune(subj)) < 2 || len([]rune(subj)) > 160 {
		setErr("Invalid subject name: enter 2–160 characters.")
		return
	}

	rawURL := strings.TrimSpace(c.addURLEd.Text())
	parsedURL, err := url.ParseRequestURI(rawURL)
	if err != nil || (parsedURL.Scheme != "http" && parsedURL.Scheme != "https") || !strings.Contains(parsedURL.Host, ".") {
		setErr("Invalid URL: enter a valid http:// or https:// link.")
		return
	}

	sem := c.addSem
	if sem < 1 || sem > 8 {
		setErr("Please select a semester (1–8).")
		return
	}

	yearsText := strings.TrimSpace(c.addYearEd.Text())
	if !pyqYearPattern.MatchString(yearsText) {
		setErr("Invalid year: use YYYY or YYYY-YYYY (e.g. 2025-26).")
		return
	}

	req := api.CreatePyqRequest{
		Code:     code,
		Subject:  subj,
		URL:      rawURL,
		Branch:   br,
		Semester: sem,
		Years:    yearsText,
		College:  college,
	}
	c.app.store.AddCustomPyqCollege(college)
	go func() {
		res, err := c.app.client.CreatePyq(req)
		if err != nil {
			setErr(err.Error())
			c.app.Invalidate()
			return
		}
		isPending := res.PendingReview || (res.Paper != nil && res.Paper.Status == "pending")
		c.mu.Lock()
		if !isPending && res.Paper != nil {
			c.papers = append([]api.PyqPaper{*res.Paper}, c.papers...)
		}
		c.showAdd = false
		c.showAddCollege = false
		c.showAddBranch = false
		c.addErr = ""
		c.addCollege = college
		if isPending {
			c.syncMsg = "PYQ submitted for admin review. It will appear once approved."
		} else {
			c.syncMsg = "PYQ paper added to the archive."
		}
		c.mu.Unlock()
		c.addCodeEd.SetText("")
		c.addSubjEd.SetText("")
		c.addURLEd.SetText("")
		c.addYearEd.SetText("2025-26")
		c.addYearCustom = false
		c.addCollegeEd.SetText("")
		if isPending {
			c.app.Toast("Submitted for admin review! It will appear once approved.")
		} else {
			c.app.Toast("PYQ added!")
		}
		c.app.Invalidate()
	}()
}

func (c *CampusScreen) Layout(gtx layout.Context) layout.Dimensions {
	u := c.app.User()
	c.mu.Lock()
	rec := c.userRecord
	c.mu.Unlock()

	verified := (u != nil && (u.IsOwner || u.VerificationStatus == "verified")) ||
		(rec != nil && rec.VerificationStatus == "verified")

	if !verified {
		return c.layoutGate(gtx)
	}

	for i := range c.subBtns {
		if c.subBtns[i].Clicked(gtx) {
			c.sub = CampusSub(i)
		}
	}

	th := c.app.th
	totalRows := 2
	var pyqFiltered []api.PyqPaper
	var pyqMatched int
	if c.sub == CampusPyqs {
		pyqFiltered, pyqMatched = c.preparePyqs(gtx)
		if len(pyqFiltered) == 0 {
			totalRows = 3
		} else {
			totalRows = 2 + len(pyqFiltered)
		}
	}

	listWidget := th.List(gtx, &c.list, totalRows, func(gtx layout.Context, idx int) layout.Dimensions {
		if idx == 0 {
			return layout.Inset{Top: 14, Bottom: 8, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				subNames := [3]string{"PYQs", "SGPA Calc", "Portals"}
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return DrawThumb(gtx, th, "hit-haldia-logo", "", 48, 48, 12)
							}),
							layout.Rigid(layout.Spacer{Width: 12}.Layout),
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.H1(gtx, "PYQ Hub")
									}),
								)
							}),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 12}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.FlowWrap(gtx, 6, 6, 3, func(gtx layout.Context, i int) layout.Dimensions {
							return th.Chip(gtx, &c.subBtns[i], subNames[i], c.sub == CampusSub(i))
						})
					}),
				)
			})
		}

		if c.sub == CampusPyqs {
			if idx == 1 {
				return layout.Inset{Top: 4, Bottom: 6, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					return c.layoutPyqControls(gtx, len(pyqFiltered), pyqMatched)
				})
			}
			if len(pyqFiltered) == 0 {
				return layout.Inset{Top: 8, Bottom: 96, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					return th.Card(gtx, 16, func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Vertical, Alignment: layout.Middle}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, "No PYQs matched") }),
							layout.Rigid(layout.Spacer{Height: 4}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, "Try clearing your scope, branch, semester, or search filters.") }),
							layout.Rigid(layout.Spacer{Height: 12}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.PrimaryBtn(gtx, &c.clearPyqBtn, "Clear all filters")
							}),
						)
					})
				})
			}
			pIdx := idx - 2
			return c.layoutPyqCard(gtx, pIdx, pyqFiltered[pIdx], len(pyqFiltered))
		}

		return layout.Inset{Top: 4, Bottom: 96, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			switch c.sub {
			case CampusCgpa:
				return c.layoutCgpa(gtx)
			default:
				return c.layoutPortals(gtx)
			}
		})
	})

	if !c.showAdd {
		return listWidget
	}
	return layout.Stack{}.Layout(gtx,
		layout.Expanded(func(gtx layout.Context) layout.Dimensions { return listWidget }),
		layout.Expanded(func(gtx layout.Context) layout.Dimensions {
			return th.BottomSheet(gtx, "Add PYQ Paper", &c.addCloseBtn, func(gtx layout.Context) layout.Dimensions {
				return c.layoutAddPyqSheet(gtx)
			})
		}),
	)
}

func (c *CampusScreen) layoutGate(gtx layout.Context) layout.Dimensions {
	for i, br := range data.HitBranches {
		if c.branchBtns[i].Clicked(gtx) {
			c.verifyBranch = br
		}
	}
	if c.verifyBtn.Clicked(gtx) {
		c.submitVerify()
	}

	c.mu.Lock()
	errMsg := c.verifyErr
	c.mu.Unlock()

	th := c.app.th
	return th.List(gtx, &c.list, 1, func(gtx layout.Context, _ int) layout.Dimensions {
		return layout.Inset{Top: 16, Bottom: 96, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return th.Card(gtx, 18, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Badge(gtx, "HIT STUDENT CHECK-IN", th.P.BrandSoft, th.P.BrandText)
					}),
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.H1(gtx, "Unlock PYQ Hub")
					}),
					layout.Rigid(layout.Spacer{Height: 6}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Muted(gtx, "Select your branch (roll number is optional) to unlock PYQs, Campus Portals, and SGPA Calculator.")
					}),
					layout.Rigid(layout.Spacer{Height: 14}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Caption(gtx, "Select Branch")
					}),
					layout.Rigid(layout.Spacer{Height: 6}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.FlowWrap(gtx, 6, 6, len(data.HitBranches), func(gtx layout.Context, i int) layout.Dimensions {
							return th.Chip(gtx, &c.branchBtns[i], data.HitBranches[i], c.verifyBranch == data.HitBranches[i])
						})
					}),
					layout.Rigid(layout.Spacer{Height: 14}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Caption(gtx, "University Roll Number (optional)")
					}),
					layout.Rigid(layout.Spacer{Height: 6}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.InputBox(gtx, &c.rollEd, "e.g. 10300123045 (optional)")
					}),
					layout.Rigid(layout.Spacer{Height: 12}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.PrimaryBtn(gtx, &c.verifyBtn, "Unlock PYQ Hub")
					}),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						if errMsg == "" {
							return layout.Dimensions{}
						}
						return layout.Inset{Top: 10}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
							l := material.Body2(th.Mat, errMsg)
							l.Color = th.P.Danger
							return l.Layout(gtx)
						})
					}),
				)
			})
		})
	})
}

func (c *CampusScreen) OpenDeepLinkPyq(id string) {
	c.sub = CampusPyqs
	c.pyqScope = "all"
	c.pyqBranch = "All"
	c.pyqSem = 0
	if id != "" {
		c.pyqSearch.SetText(id)
	}
	c.pyqCacheKey = ""
}

func (c *CampusScreen) preparePyqs(gtx layout.Context) ([]api.PyqPaper, int) {
	if c.scopeToggle.Clicked(gtx) {
		c.showScopeMenu = !c.showScopeMenu
		if c.showScopeMenu {
			c.showBrMenu = false
			c.showSemMenu = false
		}
	}
	if c.brToggle.Clicked(gtx) {
		c.showBrMenu = !c.showBrMenu
		if c.showBrMenu {
			c.showScopeMenu = false
			c.showSemMenu = false
		}
	}
	if c.semToggle.Clicked(gtx) {
		c.showSemMenu = !c.showSemMenu
		if c.showSemMenu {
			c.showScopeMenu = false
			c.showBrMenu = false
		}
	}
	filterBranches := c.activeFilterBranches()
	if len(c.pyqBrBtns) < len(filterBranches)+1 {
		c.pyqBrBtns = make([]widget.Clickable, len(filterBranches)+1)
	}
	if c.pyqBrBtns[0].Clicked(gtx) {
		c.pyqBranch = "All"
		c.showBrMenu = false
	}
	for i, br := range filterBranches {
		if c.pyqBrBtns[i+1].Clicked(gtx) {
			c.pyqBranch = br
			c.showBrMenu = false
		}
	}
	for i := range c.pyqSemBtns {
		if c.pyqSemBtns[i].Clicked(gtx) {
			c.pyqSem = i
			c.showSemMenu = false
		}
	}
	if c.syncBtn.Clicked(gtx) {
		c.syncPyqs()
	}
	if c.addToggle.Clicked(gtx) {
		if c.showAdd {
			c.showAdd = false
		} else {
			c.openAddSheet()
		}
	}
	if c.addCloseBtn.Clicked(gtx) {
		c.showAdd = false
	}
	if c.addSubmit.Clicked(gtx) {
		c.addPyq()
	}
	if c.clearPyqBtn.Clicked(gtx) {
		c.pyqScope = "all"
		c.pyqBranch = "All"
		c.pyqSem = 0
		c.pyqSearch.SetText("")
		c.showScopeMenu = false
		c.showBrMenu = false
		c.showSemMenu = false
	}

	scopes := [4]string{"all", "hit", "snu", "makaut"}
	for i := range c.pyqScopeBtns {
		if c.pyqScopeBtns[i].Clicked(gtx) {
			c.pyqScope = scopes[i]
			c.pyqBranch = "All"
			c.showScopeMenu = false
		}
	}

	c.mu.Lock()
	customCount := len(c.papers)
	c.mu.Unlock()

	q := strings.ToLower(strings.TrimSpace(c.pyqSearch.Text()))
	cacheKey := fmt.Sprintf("%s|%s|%d|%s|%d", c.pyqScope, c.pyqBranch, c.pyqSem, q, customCount)
	if cacheKey != c.pyqCacheKey {
		c.mu.Lock()
		customPapers := append([]api.PyqPaper(nil), c.papers...)
		c.mu.Unlock()

		hitPapers := make([]api.PyqPaper, 0, len(data.HitDrivePyqs)+len(customPapers))
		snuPapers := make([]api.PyqPaper, 0, 32)
		makautPapers := make([]api.PyqPaper, 0, len(data.MakautPyqs)+4)
		makautPapers = append(makautPapers, data.MakautPyqs...)
		seenIDs := make(map[string]bool, len(data.HitDrivePyqs))
		for _, p := range data.HitDrivePyqs {
			seenIDs[p.ID] = true
			hitPapers = append(hitPapers, p)
		}
		for _, p := range customPapers {
			if p.Status == "pending" || p.Status == "rejected" {
				continue
			}
			if !seenIDs[p.ID] && !strings.HasPrefix(p.ID, "hit-2526") && !strings.HasPrefix(p.ID, "hit-it-") && !strings.HasPrefix(p.ID, "hit-cse-") {
				lowerCollege := strings.ToLower(p.College)
				if strings.HasPrefix(p.ID, "snu-") || strings.Contains(lowerCollege, "sister nivedita") || strings.Contains(lowerCollege, "snu") {
					snuPapers = append(snuPapers, p)
				} else if strings.Contains(lowerCollege, "makaut") {
					makautPapers = append(makautPapers, p)
				} else {
					hitPapers = append(hitPapers, p)
				}
			}
		}

		var papers []api.PyqPaper
		switch c.pyqScope {
		case "hit":
			papers = hitPapers
		case "snu":
			papers = snuPapers
		case "makaut":
			papers = makautPapers
		default:
			papers = make([]api.PyqPaper, 0, len(hitPapers)+len(snuPapers)+len(makautPapers))
			papers = append(papers, hitPapers...)
			papers = append(papers, snuPapers...)
			papers = append(papers, makautPapers...)
		}

		type scoredPyq struct {
			paper api.PyqPaper
			score int
		}
		var matched []scoredPyq
		for _, p := range papers {
			if !branchMatchesFilter(p.Branch, c.pyqBranch) {
				continue
			}
			if c.pyqSem > 0 && p.Semester != c.pyqSem {
				continue
			}
			sc := 1
			if q != "" {
				if p.ID == q {
					sc = 1000
				} else {
					sc = fuzzyScore(q, p.ID, p.Code, p.Subject, p.College, p.Branch, p.Years)
				}
				if sc == 0 {
					continue
				}
			}
			matched = append(matched, scoredPyq{paper: p, score: sc})
		}
		if q != "" {
			sort.SliceStable(matched, func(i, j int) bool {
				return matched[i].score > matched[j].score
			})
		}
		filtered := make([]api.PyqPaper, len(matched))
		for i, m := range matched {
			filtered[i] = m.paper
		}
		totalMatched := len(filtered)
		if len(filtered) > 60 {
			filtered = filtered[:60]
		}
		c.pyqCacheKey = cacheKey
		c.pyqCachedPapers = filtered
		c.pyqCachedMatched = totalMatched
	}

	filtered := c.pyqCachedPapers
	if len(c.paperBtns) < len(filtered) {
		c.paperBtns = make([]widget.Clickable, len(filtered))
	}
	if len(c.pyqSaveBtns) < len(filtered) {
		c.pyqSaveBtns = make([]widget.Clickable, len(filtered))
	}
	if len(c.pyqShareBtns) < len(filtered) {
		c.pyqShareBtns = make([]widget.Clickable, len(filtered))
	}
	for i := range filtered {
		if c.pyqShareBtns[i].Clicked(gtx) {
			p := filtered[i]
			shareURL := fmt.Sprintf("%s/campus?pyq=%s", platform.DefaultFrontendURL(), url.QueryEscape(p.ID))
			c.app.ShareLink(gtx, fmt.Sprintf("%s (%s)", p.Subject, p.Code), shareURL)
			continue
		}
		if c.pyqSaveBtns[i].Clicked(gtx) {
			p := filtered[i]
			saved := c.app.store.ToggleBookmark(store.SavedBookmark{
				Key:      "pyq:" + p.ID,
				Kind:     "pyq",
				Title:    p.Subject,
				Subtitle: fmt.Sprintf("%s · Sem %d · %s", p.Branch, p.Semester, p.Years),
				URL:      p.URL,
				Meta:     p.Code,
			})
			c.app.PushSavedToCloud()
			if saved {
				c.app.Toast("Saved PYQ")
			} else {
				c.app.Toast("Removed from Saved")
			}
			continue
		}
		if c.paperBtns[i].Clicked(gtx) {
			openExternal(c.app, filtered[i].URL)
		}
	}
	return filtered, c.pyqCachedMatched
}

func (c *CampusScreen) layoutPyqControls(gtx layout.Context, shownCount, totalMatched int) layout.Dimensions {
	c.mu.Lock()
	syncMsg := c.syncMsg
	c.mu.Unlock()
	scopes := [4]string{"all", "hit", "snu", "makaut"}
	scopeLabels := [4]string{"All PYQs", "HIT Haldia", "SNU", "MAKAUT"}

	th := c.app.th
	cntLbl := fmt.Sprintf("%d papers", totalMatched)
	if totalMatched > shownCount {
		cntLbl = fmt.Sprintf("%d / %d", shownCount, totalMatched)
	}
	children := []layout.FlexChild{
		layout.Rigid(func(gtx layout.Context) layout.Dimensions {
			return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return th.SecondaryBtn(gtx, &c.syncBtn, "Sync PYQs")
				}),
				layout.Rigid(layout.Spacer{Width: 6}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					lbl := "+ Add PYQ"
					if c.showAdd {
						lbl = "Close"
					}
					return th.SecondaryBtn(gtx, &c.addToggle, lbl)
				}),
				layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
					return layout.Dimensions{Size: image.Pt(gtx.Constraints.Max.X, 1)}
				}),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return th.Caption(gtx, cntLbl)
				}),
			)
		}),
	}
	if syncMsg != "" {
		children = append(children,
			layout.Rigid(layout.Spacer{Height: 6}.Layout),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return th.Caption(gtx, syncMsg)
			}),
		)
	}

	brLbl := "Branch: " + c.pyqBranch + " v"
	semLbl := "Sem: All v"
	if c.pyqSem > 0 {
		semLbl = fmt.Sprintf("Sem: %d v", c.pyqSem)
	}

	children = append(children,
		layout.Rigid(layout.Spacer{Height: 8}.Layout),
		layout.Rigid(func(gtx layout.Context) layout.Dimensions {
			return th.FlowWrap(gtx, 6, 6, 4, func(gtx layout.Context, i int) layout.Dimensions {
				return th.Chip(gtx, &c.pyqScopeBtns[i], scopeLabels[i], c.pyqScope == scopes[i])
			})
		}),
		layout.Rigid(layout.Spacer{Height: 8}.Layout),
		layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.InputBox(gtx, &c.pyqSearch, "Search PYQs by code, subject, or year...") }),
		layout.Rigid(layout.Spacer{Height: 8}.Layout),
		layout.Rigid(func(gtx layout.Context) layout.Dimensions {
			return th.FlowWrap(gtx, 6, 6, 2, func(gtx layout.Context, i int) layout.Dimensions {
				if i == 0 {
					return th.Chip(gtx, &c.brToggle, brLbl, c.showBrMenu || c.pyqBranch != "All")
				}
				return th.Chip(gtx, &c.semToggle, semLbl, c.showSemMenu || c.pyqSem != 0)
			})
		}),
		layout.Rigid(layout.Spacer{Height: 6}.Layout),
		layout.Rigid(func(gtx layout.Context) layout.Dimensions {
			if !c.showBrMenu {
				return layout.Dimensions{}
			}
			filterBranches := c.activeFilterBranches()
			return layout.Inset{Bottom: 8}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.Card(gtx, 12, func(gtx layout.Context) layout.Dimensions {
					return th.FlowWrap(gtx, 6, 6, len(filterBranches)+1, func(gtx layout.Context, i int) layout.Dimensions {
						if i == 0 {
							return th.Chip(gtx, &c.pyqBrBtns[0], "All", c.pyqBranch == "All")
						}
						br := filterBranches[i-1]
						return th.Chip(gtx, &c.pyqBrBtns[i], br, c.pyqBranch == br)
					})
				})
			})
		}),
		layout.Rigid(func(gtx layout.Context) layout.Dimensions {
			if !c.showSemMenu {
				return layout.Dimensions{}
			}
			return layout.Inset{Bottom: 8}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.Card(gtx, 12, func(gtx layout.Context) layout.Dimensions {
					return th.FlowWrap(gtx, 6, 6, 9, func(gtx layout.Context, i int) layout.Dimensions {
						lbl := "All Sem"
						if i > 0 {
							lbl = fmt.Sprintf("Sem %d", i)
						}
						return th.Chip(gtx, &c.pyqSemBtns[i], lbl, c.pyqSem == i)
					})
				})
			})
		}),
		layout.Rigid(layout.Spacer{Height: 4}.Layout),
	)

	return layout.Flex{Axis: layout.Vertical}.Layout(gtx, children...)
}

func formatBranchBadge(raw string) string {
	parts := strings.Split(raw, ",")
	clean := make([]string, 0, len(parts))
	for _, p := range parts {
		t := strings.TrimSpace(p)
		if t != "" {
			clean = append(clean, t)
		}
	}
	if len(clean) > 2 {
		return fmt.Sprintf("%d branches", len(clean))
	}
	if len(clean) == 0 {
		return raw
	}
	return strings.Join(clean, ", ")
}

func (c *CampusScreen) layoutAddPyqSheet(gtx layout.Context) layout.Dimensions {
	th := c.app.th
	collegeOpts := c.collegeOptions()
	totalCollegeBtns := len(collegeOpts) + 1
	if len(c.addCollegeBtns) < totalCollegeBtns {
		c.addCollegeBtns = make([]widget.Clickable, totalCollegeBtns)
	}
	if c.addCollegeToggle.Clicked(gtx) {
		c.showAddCollege = !c.showAddCollege
		if c.showAddCollege {
			c.showAddBranch = false
		}
	}
	if c.addBranchToggle.Clicked(gtx) {
		c.showAddBranch = !c.showAddBranch
		if c.showAddBranch {
			c.showAddCollege = false
		}
	}
	for i := range collegeOpts {
		if c.addCollegeBtns[i].Clicked(gtx) {
			c.addCollege = collegeOpts[i]
			c.showAddCollege = false
		}
	}
	if c.addCollegeBtns[len(collegeOpts)].Clicked(gtx) {
		c.addCollege = "Other"
		c.showAddCollege = false
	}
	addBrOpts := c.addFormBranches()
	if len(c.addBranchBtns) < len(addBrOpts) {
		c.addBranchBtns = make([]widget.Clickable, len(addBrOpts))
	}
	for i, br := range addBrOpts {
		if c.addBranchBtns[i].Clicked(gtx) {
			c.toggleAddBranch(br)
		}
	}
	if c.addNewBranchBtn.Clicked(gtx) {
		nb := strings.TrimSpace(c.addBranchEd.Text())
		if nb != "" {
			exists := false
			for _, b := range c.customBranches {
				if strings.EqualFold(b, nb) {
					nb = b
					exists = true
					break
				}
			}
			if !exists {
				c.customBranches = append(c.customBranches, nb)
			}
			delete(c.addBranches, "Common")
			c.addBranches[nb] = true
			c.addBranchEd.SetText("")
		}
	}
	for i := range c.addSemBtns {
		if c.addSemBtns[i].Clicked(gtx) {
			c.addSem = i + 1
			c.addSemManual = true
		}
	}
	for i, yp := range addYearPresets {
		if c.addYearBtns[i].Clicked(gtx) {
			if yp == "Other" {
				c.addYearCustom = true
			} else {
				c.addYearCustom = false
				c.addYearEd.SetText(yp)
			}
		}
	}
	if !c.addSemManual {
		if m := codeSemRegex.FindStringSubmatch(strings.TrimSpace(c.addCodeEd.Text())); len(m) == 2 {
			if parsedSem, err := strconv.Atoi(m[1]); err == nil && parsedSem >= 1 && parsedSem <= 8 {
				c.addSem = parsedSem
			}
		}
	}

	colLbl := c.addCollege
	if colLbl == "" {
		colLbl = "HIT Haldia"
	}
	addBrLbl := c.selectedAddBranchString()
	curYear := strings.TrimSpace(c.addYearEd.Text())
	c.mu.Lock()
	addErrMsg := c.addErr
	c.mu.Unlock()

	formChildren := []layout.FlexChild{
		layout.Rigid(func(gtx layout.Context) layout.Dimensions {
			return th.FlowWrap(gtx, 6, 6, 2, func(gtx layout.Context, i int) layout.Dimensions {
				if i == 0 {
					return th.Chip(gtx, &c.addCollegeToggle, "College: "+colLbl+" v", c.showAddCollege)
				}
				return th.Chip(gtx, &c.addBranchToggle, "Branch: "+addBrLbl+" v", c.showAddBranch)
			})
		}),
	}
	if c.showAddCollege {
		formChildren = append(formChildren,
			layout.Rigid(layout.Spacer{Height: 8}.Layout),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return th.FlowWrap(gtx, 6, 6, totalCollegeBtns, func(gtx layout.Context, i int) layout.Dimensions {
					if i < len(collegeOpts) {
						return th.Chip(gtx, &c.addCollegeBtns[i], collegeOpts[i], c.addCollege == collegeOpts[i])
					}
					return th.Chip(gtx, &c.addCollegeBtns[i], "Other...", c.addCollege == "Other")
				})
			}),
		)
	}
	if c.showAddBranch {
		formChildren = append(formChildren,
			layout.Rigid(layout.Spacer{Height: 8}.Layout),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return th.FlowWrap(gtx, 6, 6, len(addBrOpts), func(gtx layout.Context, i int) layout.Dimensions {
					br := addBrOpts[i]
					return th.Chip(gtx, &c.addBranchBtns[i], br, c.addBranches[br])
				})
			}),
			layout.Rigid(layout.Spacer{Height: 6}.Layout),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
					layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
						return th.InputBox(gtx, &c.addBranchEd, "New branch (e.g. Robotics)")
					}),
					layout.Rigid(layout.Spacer{Width: 6}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.SecondaryBtn(gtx, &c.addNewBranchBtn, "+ Add")
					}),
				)
			}),
		)
	}
	if c.addCollege == "Other" {
		formChildren = append(formChildren,
			layout.Rigid(layout.Spacer{Height: 8}.Layout),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return th.InputBox(gtx, &c.addCollegeEd, "College / University Name")
			}),
		)
	}
	formChildren = append(formChildren,
		layout.Rigid(layout.Spacer{Height: 8}.Layout),
		layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.InputBox(gtx, &c.addCodeEd, "Paper Code (e.g. PCC-CS501)") }),
		layout.Rigid(layout.Spacer{Height: 8}.Layout),
		layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.InputBox(gtx, &c.addSubjEd, "Subject Name") }),
		layout.Rigid(layout.Spacer{Height: 8}.Layout),
		layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.InputBox(gtx, &c.addURLEd, "PDF / Drive URL (https://...)") }),
		layout.Rigid(layout.Spacer{Height: 10}.Layout),
		layout.Rigid(func(gtx layout.Context) layout.Dimensions {
			return th.Caption(gtx, "Semester")
		}),
		layout.Rigid(layout.Spacer{Height: 4}.Layout),
		layout.Rigid(func(gtx layout.Context) layout.Dimensions {
			return th.FlowWrap(gtx, 6, 6, 8, func(gtx layout.Context, i int) layout.Dimensions {
				return th.Chip(gtx, &c.addSemBtns[i], fmt.Sprintf("%d", i+1), c.addSem == i+1)
			})
		}),
		layout.Rigid(layout.Spacer{Height: 10}.Layout),
		layout.Rigid(func(gtx layout.Context) layout.Dimensions {
			return th.Caption(gtx, "Academic Year")
		}),
		layout.Rigid(layout.Spacer{Height: 4}.Layout),
		layout.Rigid(func(gtx layout.Context) layout.Dimensions {
			return th.FlowWrap(gtx, 6, 6, len(addYearPresets), func(gtx layout.Context, i int) layout.Dimensions {
				yp := addYearPresets[i]
				active := (yp == "Other" && c.addYearCustom) || (!c.addYearCustom && curYear == yp)
				return th.Chip(gtx, &c.addYearBtns[i], yp, active)
			})
		}),
	)
	if c.addYearCustom {
		formChildren = append(formChildren,
			layout.Rigid(layout.Spacer{Height: 6}.Layout),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return th.InputBox(gtx, &c.addYearEd, "Year (e.g. 2021-2022)")
			}),
		)
	}
	formChildren = append(formChildren, layout.Rigid(layout.Spacer{Height: 10}.Layout))
	if addErrMsg != "" {
		formChildren = append(formChildren,
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				l := material.Body2(th.Mat, addErrMsg)
				l.Color = th.P.Danger
				return l.Layout(gtx)
			}),
			layout.Rigid(layout.Spacer{Height: 6}.Layout),
		)
	}
	formChildren = append(formChildren,
		layout.Rigid(func(gtx layout.Context) layout.Dimensions {
			msg := "Submissions are reviewed by an admin before appearing to all users."
			btnLbl := "Submit for Review"
			if u := c.app.User(); u != nil && u.IsOwner {
				msg = "Admin mode: publishes immediately to the archive."
				btnLbl = "Save PYQ"
			}
			return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
				layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, msg) }),
				layout.Rigid(layout.Spacer{Height: 8}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.PrimaryBtn(gtx, &c.addSubmit, btnLbl) }),
			)
		}),
	)
	return layout.Flex{Axis: layout.Vertical}.Layout(gtx, formChildren...)
}

func (c *CampusScreen) layoutPyqCard(gtx layout.Context, idx int, p api.PyqPaper, total int) layout.Dimensions {
	th := c.app.th
	isSaved := c.app.store.IsBookmarked("pyq:" + p.ID)
	bottom := unit.Dp(8)
	if idx == total-1 {
		bottom = dockClearance
	}
	return layout.Inset{Top: 4, Bottom: bottom, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
		return c.paperBtns[idx].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return th.AccentCard(gtx, 14, th.P.Warn, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.Badge(gtx, fmt.Sprintf("%s · %s · Sem %d · %s", p.Code, formatBranchBadge(p.Branch), p.Semester, p.Years), th.P.Surface2, th.P.BrandText)
							}),
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return layout.Dimensions{Size: image.Pt(gtx.Constraints.Max.X, 1)}
							}),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.SaveIconBtn(gtx, &c.pyqSaveBtns[idx], isSaved)
							}),
							layout.Rigid(layout.Spacer{Width: 6}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.ShareIconBtn(gtx, &c.pyqShareBtns[idx])
							}),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 6}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						l := material.Body1(th.Mat, p.Subject)
						l.Color = th.P.Text
						l.Font.Weight = font.SemiBold
						return l.Layout(gtx)
					}),
					layout.Rigid(layout.Spacer{Height: 4}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Caption(gtx, "Tap to open PDF / portal ->")
					}),
				)
			})
		})
	})
}

func (c *CampusScreen) layoutCgpa(gtx layout.Context) layout.Dimensions {
	changed := false
	for i := range c.cgpaRows {
		if c.cgpaGrdBtns[i].Clicked(gtx) {
			cur := c.cgpaRows[i].Grade
			next := gradeOrder[0]
			for gi, g := range gradeOrder {
				if g == cur {
					next = gradeOrder[(gi+1)%len(gradeOrder)]
					break
				}
			}
			c.cgpaRows[i].Grade = next
			changed = true
		}
		if c.cgpaDelBtns[i].Clicked(gtx) && len(c.cgpaRows) > 1 {
			rows := append([]store.CgpaRow(nil), c.cgpaRows[:i]...)
			rows = append(rows, c.cgpaRows[i+1:]...)
			c.initCgpa(rows)
			c.persistCgpa()
			break
		}
	}
	if c.cgpaAddBtn.Clicked(gtx) {
		rows := append(c.cgpaRows, store.CgpaRow{
			Name:    fmt.Sprintf("Subject %d", len(c.cgpaRows)+1),
			Credits: 3,
			Grade:   "E",
		})
		c.initCgpa(rows)
		changed = true
	}
	if changed {
		c.persistCgpa()
	}

	var totCred, weighted float64
	for i, r := range c.cgpaRows {
		cr := r.Credits
		if v, err := strconv.ParseFloat(strings.TrimSpace(c.cgpaCredEds[i].Text()), 64); err == nil && v >= 0 {
			cr = v
		}
		totCred += cr
		weighted += cr * gradePoints[r.Grade]
	}
	sgpa := 0.0
	pct := 0.0
	if totCred > 0 {
		sgpa = weighted / totCred
		if sgpa > 0.75 {
			pct = (sgpa - 0.75) * 10
		}
	}

	th := c.app.th
	kids := []layout.FlexChild{
		layout.Rigid(func(gtx layout.Context) layout.Dimensions {
			return th.Card(gtx, 16, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
					layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "SGPA") }),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H1(gtx, fmt.Sprintf("%.2f", sgpa)) }),
						)
					}),
					layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "MAKAUT %") }),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H1(gtx, fmt.Sprintf("%.1f%%", pct)) }),
						)
					}),
				)
			})
		}),
		layout.Rigid(layout.Spacer{Height: 10}.Layout),
	}

	for i := range c.cgpaRows {
		idx := i
		kids = append(kids,
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return layout.Inset{Bottom: 8}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					return th.Card(gtx, 12, func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.InputBox(gtx, c.cgpaNameEds[idx], "Subject")
							}),
							layout.Rigid(layout.Spacer{Height: 8}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
										return th.InputBox(gtx, c.cgpaCredEds[idx], "Credits")
									}),
									layout.Rigid(layout.Spacer{Width: 8}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										g := c.cgpaRows[idx].Grade
										return th.SecondaryBtn(gtx, &c.cgpaGrdBtns[idx], fmt.Sprintf("%s (%g)", g, gradePoints[g]))
									}),
									layout.Rigid(layout.Spacer{Width: 8}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.DangerBtn(gtx, &c.cgpaDelBtns[idx], "Del")
									}),
								)
							}),
						)
					})
				})
			}),
		)
	}

	kids = append(kids,
		layout.Rigid(func(gtx layout.Context) layout.Dimensions {
			return th.PrimaryBtn(gtx, &c.cgpaAddBtn, "+ Add Subject")
		}),
	)
	return layout.Flex{Axis: layout.Vertical}.Layout(gtx, kids...)
}

func (c *CampusScreen) layoutPortals(gtx layout.Context) layout.Dimensions {
	for i, p := range data.HitPortals {
		if c.linkBtns[i].Clicked(gtx) {
			openExternal(c.app, p.URL)
		}
	}
	th := c.app.th
	var kids []layout.FlexChild
	for i, p := range data.HitPortals {
		idx := i
		portal := p
		kids = append(kids,
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return layout.Inset{Bottom: 8}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					return c.linkBtns[idx].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
						return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
							return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
								layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, portal.Title) }),
								layout.Rigid(layout.Spacer{Height: 4}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, portal.Subtitle) }),
							)
						})
					})
				})
			}),
		)
	}
	kids = append(kids, layout.Rigid(layout.Spacer{Height: 8}.Layout))
	for _, tr := range data.PlacementTracks {
		track := tr
		kids = append(kids,
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return layout.Inset{Bottom: 8}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
						bKids := []layout.FlexChild{
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Badge(gtx, track.Tag, th.P.BrandSoft, th.P.BrandText) }),
							layout.Rigid(layout.Spacer{Height: 8}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, track.Title) }),
							layout.Rigid(layout.Spacer{Height: 4}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, track.Description) }),
							layout.Rigid(layout.Spacer{Height: 8}.Layout),
						}
						for _, b := range track.Bullets {
							bullet := "• " + b
							bKids = append(bKids, layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.Caption(gtx, bullet)
							}))
						}
						return layout.Flex{Axis: layout.Vertical}.Layout(gtx, bKids...)
					})
				})
			}),
		)
	}
	return layout.Flex{Axis: layout.Vertical}.Layout(gtx, kids...)
}
