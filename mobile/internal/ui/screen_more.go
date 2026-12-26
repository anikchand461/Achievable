package ui

import (
	"fmt"
	"math"
	"strings"
	"sync"
	"time"

	"campushive/mobile/internal/api"
	"campushive/mobile/internal/data"
	"campushive/mobile/internal/updater"
	"gioui.org/font"
	"gioui.org/layout"
	"gioui.org/op"
	"gioui.org/widget"
	"gioui.org/widget/material"
)

type MoreScreen struct {
	app  *App
	list widget.List

	hubBtns    [8]widget.Clickable
	updChkBtn  widget.Clickable
	updInstBtn widget.Clickable

	// News
	mu          sync.Mutex
	articles    []api.NewsArticle
	newsLoading bool
	newsLive    bool
	newsSrc    string
	newsSearch widget.Editor
	newsSrcBtn [4]widget.Clickable
	newsRefBtn widget.Clickable
	newsBtns   []widget.Clickable

	// Issues (Programs)
	issues     []api.GitHubIssue
	issuesLive bool
	progBtns   []widget.Clickable
	issueBtns  []widget.Clickable

	// Deals
	dealCat      string
	dealFreeOnly bool
	dealCatBtns  []widget.Clickable
	dealFreeBtn  widget.Clickable
	dealBtns     []widget.Clickable

	// Saved & This Week
	savedClearBtn widget.Clickable
	resItemBtns   []widget.Clickable

	// Submit & Feedback
	subTitleEd   widget.Editor
	subURLEd     widget.Editor
	subNoteEd    widget.Editor
	subShelfIdx  int
	subTypeIdx   int
	subPriceIdx  int
	subShelfBtn  widget.Clickable
	subTypeBtn   widget.Clickable
	subPriceBtn  widget.Clickable
	subSendBtn   widget.Clickable

	fbCatIdx  int
	fbCatBtn  widget.Clickable
	fbMsgEd   widget.Editor
	fbSendBtn widget.Clickable
}

var (
	newsSources  = []string{"All", "Hacker News", "Dev.to", "Lobste.rs"}
	fbCategories = []string{"Feature request", "Bug report", "Resource suggestion", "Campus Hub"}
)

func NewMoreScreen(a *App) *MoreScreen {
	return &MoreScreen{
		app:         a,
		list:        widget.List{List: layout.List{Axis: layout.Vertical}},
		articles:    a.store.Get().CachedNews,
		newsSrc:     "All",
		newsSearch:  widget.Editor{SingleLine: true},
		dealCat:     "All",
		dealCatBtns: make([]widget.Clickable, len(data.DealCategories)),
		progBtns:    make([]widget.Clickable, len(data.Programs)),
		subTitleEd:  widget.Editor{SingleLine: true},
		subURLEd:    widget.Editor{SingleLine: true},
		subNoteEd:   widget.Editor{SingleLine: false},
		fbMsgEd:     widget.Editor{SingleLine: false},
	}
}

func (m *MoreScreen) LoadNews() {
	m.mu.Lock()
	m.newsLoading = true
	m.mu.Unlock()
	go func() {
		res, err := m.app.client.ListNews()
		m.mu.Lock()
		m.newsLoading = false
		if err != nil {
			m.mu.Unlock()
			m.app.Toast("News load failed: " + err.Error())
			m.app.Invalidate()
			return
		}
		m.articles = res.Articles
		m.newsLive = res.Live
		m.mu.Unlock()
		m.app.store.SetCachedNews(res.Articles)
		m.app.Invalidate()
	}()
}

func (m *MoreScreen) LoadIssues() {
	go func() {
		res, err := m.app.client.ListIssues()
		if err != nil {
			return
		}
		m.mu.Lock()
		m.issues = res.Issues
		m.issuesLive = res.Live
		m.mu.Unlock()
		m.app.Invalidate()
	}()
}

func (m *MoreScreen) LayoutHub(gtx layout.Context) layout.Dimensions {
	u := m.app.User()
	isOwner := u != nil && u.IsOwner

	type hubItem struct {
		title string
		sub   string
		dest  SubScreen
	}
	items := []hubItem{
		{"Tech Feed", "Live Hacker News, Dev.to & Lobste.rs", SubNews},
		{"This Week", "Recently added curated picks", SubThisWeek},
		{"Saved Bookmarks", fmt.Sprintf("%d saved resources", len(m.app.store.Get().SavedSlugs)), SubSaved},
		{"Submit & Feedback", "Propose a resource or send feedback", SubSubmit},
		{"Open Source & Issues", "GSoC, LFX, Outreachy + Good First Issues", SubPrograms},
		{"Student Deals", "Free & discounted tools for students", SubDeals},
		{"About CampusHive", "Curation standards & 9-point rubric", SubAbout},
	}
	if isOwner {
		items = append(items, hubItem{"Admin Console", "Moderate submissions & manage users", SubAdmin})
	}

	for i, it := range items {
		if m.hubBtns[i].Clicked(gtx) {
			m.app.OpenSub(it.dest)
		}
	}

	if m.updChkBtn.Clicked(gtx) {
		m.app.updater.CheckAndDownload(true)
	}
	if m.updInstBtn.Clicked(gtx) {
		if err := m.app.updater.Install(); err != nil {
			m.app.Toast("Install error: " + err.Error())
		}
	}

	th := m.app.th
	return material.List(th.Mat, &m.list).Layout(gtx, len(items)+2, func(gtx layout.Context, idx int) layout.Dimensions {
		if idx == 0 {
			return layout.Inset{Top: 14, Bottom: 8, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H1(gtx, "More") }),
					layout.Rigid(layout.Spacer{Height: 4}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Muted(gtx, "Feeds, bookmarks, submissions, perks, and app updates.")
					}),
				)
			})
		}
		if idx == 1 {
			return layout.Inset{Top: 4, Bottom: 8, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return m.layoutUpdateCard(gtx, th)
			})
		}
		it := items[idx-2]
		return layout.Inset{Top: 5, Bottom: 5, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return m.hubBtns[idx-2].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.Card(gtx, 15, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
						layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
							return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
								layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, it.title) }),
								layout.Rigid(layout.Spacer{Height: 2}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, it.sub) }),
							)
						}),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.Muted(gtx, ">")
						}),
					)
				})
			})
		})
	})
}

func (m *MoreScreen) layoutUpdateCard(gtx layout.Context, th *Theme) layout.Dimensions {
	st := m.app.updater.State()
	statusText := fmt.Sprintf("Current version: %s · Checks every 2 days", updater.AppVersion)
	switch st.Status {
	case updater.StatusChecking:
		statusText = "Checking GitHub Releases for updates..."
	case updater.StatusDownloading:
		if st.TotalBytes > 0 {
			statusText = fmt.Sprintf("Downloading %s (%d%%)...", st.LatestVersion, int(st.Progress*100))
		} else {
			statusText = fmt.Sprintf("Downloading %s (%.1f MB)...", st.LatestVersion, float64(st.DownloadedBytes)/(1024*1024))
		}
	case updater.StatusReady:
		statusText = fmt.Sprintf("Update %s ready to install!", st.LatestVersion)
	case updater.StatusUpToDate:
		statusText = fmt.Sprintf("Up to date (%s)", updater.AppVersion)
	case updater.StatusError:
		statusText = "Update check: " + st.Error
	}

	kids := []layout.FlexChild{
		layout.Rigid(func(gtx layout.Context) layout.Dimensions {
			return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
				layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, "App Updates") }),
						layout.Rigid(layout.Spacer{Height: 2}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, statusText) }),
					)
				}),
				layout.Rigid(layout.Spacer{Width: 8}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					if st.Status == updater.StatusReady {
						return th.PrimaryBtn(gtx, &m.updInstBtn, "Install")
					}
					if st.Status == updater.StatusDownloading || st.Status == updater.StatusChecking {
						return th.Badge(gtx, "Working...", th.P.BrandSoft, th.P.BrandText)
					}
					return th.SecondaryBtn(gtx, &m.updChkBtn, "Check")
				}),
			)
		}),
	}

	if st.Status == updater.StatusDownloading || st.Status == updater.StatusChecking {
		gtx.Execute(op.InvalidateCmd{At: gtx.Now.Add(40 * time.Millisecond)})
		frac := st.Progress
		if st.Status == updater.StatusChecking || st.TotalBytes <= 0 {
			frac = float32(0.2 + 0.6*(0.5+0.5*math.Sin(float64(gtx.Now.UnixMilli())/240.0)))
		}
		kids = append(kids,
			layout.Rigid(layout.Spacer{Height: 10}.Layout),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return th.ProgressBar(gtx, frac)
			}),
		)
	}

	return th.AccentCard(gtx, 14, th.P.Brand, func(gtx layout.Context) layout.Dimensions {
		return layout.Flex{Axis: layout.Vertical}.Layout(gtx, kids...)
	})
}

func (m *MoreScreen) LayoutNews(gtx layout.Context) layout.Dimensions {
	for i, s := range newsSources {
		if m.newsSrcBtn[i].Clicked(gtx) {
			m.newsSrc = s
		}
	}
	if m.newsRefBtn.Clicked(gtx) {
		m.LoadNews()
		m.app.Toast("Refreshing tech feed...")
	}

	m.mu.Lock()
	arts := append([]api.NewsArticle(nil), m.articles...)
	loading := m.newsLoading
	m.mu.Unlock()

	q := strings.ToLower(strings.TrimSpace(m.newsSearch.Text()))
	var filtered []api.NewsArticle
	for _, a := range arts {
		if m.newsSrc != "All" && a.Source != m.newsSrc {
			continue
		}
		if q != "" && !strings.Contains(strings.ToLower(a.Title+" "+a.Tag), q) {
			continue
		}
		filtered = append(filtered, a)
	}
	if len(m.newsBtns) < len(filtered) {
		m.newsBtns = make([]widget.Clickable, len(filtered))
	}
	for i := range filtered {
		if m.newsBtns[i].Clicked(gtx) {
			openExternal(m.app, filtered[i].URL)
		}
	}

	th := m.app.th
	count := len(filtered) + 1
	showShimmer := loading && len(filtered) == 0
	if showShimmer {
		count = 4
	}
	return material.List(th.Mat, &m.list).Layout(gtx, count, func(gtx layout.Context, idx int) layout.Dimensions {
		if idx == 0 {
			return layout.Inset{Top: 14, Bottom: 8, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return th.H1(gtx, "Tech Feed") }),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.SecondaryBtn(gtx, &m.newsRefBtn, "Refresh") }),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.InputBox(gtx, &m.newsSearch, "Search articles...") }),
					layout.Rigid(layout.Spacer{Height: 8}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.FlowWrap(gtx, 6, 6, len(newsSources), func(gtx layout.Context, i int) layout.Dimensions {
							return th.Chip(gtx, &m.newsSrcBtn[i], newsSources[i], m.newsSrc == newsSources[i])
						})
					}),
				)
			})
		}
		if showShimmer {
			return layout.Inset{Top: 5, Bottom: 5, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.ShimmerCard(gtx)
			})
		}
		a := filtered[idx-1]
		return layout.Inset{Top: 5, Bottom: 5, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return m.newsBtns[idx-1].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.Badge(gtx, a.Source, th.P.BrandSoft, th.P.BrandText)
						}),
						layout.Rigid(layout.Spacer{Height: 6}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							l := material.Body1(th.Mat, a.Title)
							l.Color = th.P.Text
							l.Font.Weight = font.SemiBold
							return l.Layout(gtx)
						}),
						layout.Rigid(layout.Spacer{Height: 4}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.Caption(gtx, fmt.Sprintf("%d pts · %d comments", a.Points, a.Comments))
						}),
					)
				})
			})
		})
	})
}

func (m *MoreScreen) LayoutThisWeek(gtx layout.Context) layout.Dimensions {
	var items []data.Resource
	for _, r := range data.Resources {
		if r.IsThisWeek {
			items = append(items, r)
		}
	}
	return m.layoutResourceList(gtx, "This Week", "Recently added curated resources.", items, false)
}

func (m *MoreScreen) LayoutSaved(gtx layout.Context) layout.Dimensions {
	if m.savedClearBtn.Clicked(gtx) {
		m.app.store.ClearSaved()
		m.app.Toast("Cleared saved bookmarks")
	}
	slugs := m.app.store.Get().SavedSlugs
	var items []data.Resource
	for _, sl := range slugs {
		if r, ok := data.ResourceBySlug(sl); ok {
			items = append(items, r)
		}
	}
	return m.layoutResourceList(gtx, "Saved Bookmarks", fmt.Sprintf("%d saved locally on this device.", len(items)), items, len(items) > 0)
}

func (m *MoreScreen) layoutResourceList(gtx layout.Context, title, sub string, items []data.Resource, showClear bool) layout.Dimensions {
	if len(m.resItemBtns) < len(items) {
		m.resItemBtns = make([]widget.Clickable, len(items))
	}
	for i := range items {
		if m.resItemBtns[i].Clicked(gtx) {
			m.app.OpenResource(items[i])
		}
	}
	th := m.app.th
	return material.List(th.Mat, &m.list).Layout(gtx, len(items)+1, func(gtx layout.Context, idx int) layout.Dimensions {
		if idx == 0 {
			return layout.Inset{Top: 14, Bottom: 8, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return th.H1(gtx, title) }),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								if !showClear {
									return layout.Dimensions{}
								}
								return th.DangerBtn(gtx, &m.savedClearBtn, "Clear All")
							}),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 4}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, sub) }),
				)
			})
		}
		r := items[idx-1]
		return layout.Inset{Top: 5, Bottom: 5, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return m.resItemBtns[idx-1].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, r.Title) }),
						layout.Rigid(layout.Spacer{Height: 4}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, r.Summary) }),
					)
				})
			})
		})
	})
}

func (m *MoreScreen) LayoutSubmit(gtx layout.Context) layout.Dimensions {
	if m.subShelfBtn.Clicked(gtx) {
		m.subShelfIdx = (m.subShelfIdx + 1) % len(data.Shelves)
	}
	types := exploreTypes[1:]
	if m.subTypeBtn.Clicked(gtx) {
		m.subTypeIdx = (m.subTypeIdx + 1) % len(types)
	}
	prices := explorePricing[1:]
	if m.subPriceBtn.Clicked(gtx) {
		m.subPriceIdx = (m.subPriceIdx + 1) % len(prices)
	}
	if m.subSendBtn.Clicked(gtx) {
		req := api.CreateSubmissionRequest{
			Title:   strings.TrimSpace(m.subTitleEd.Text()),
			URL:     strings.TrimSpace(m.subURLEd.Text()),
			Shelf:   data.Shelves[m.subShelfIdx].Slug,
			Type:    types[m.subTypeIdx],
			Pricing: prices[m.subPriceIdx],
			Note:    strings.TrimSpace(m.subNoteEd.Text()),
		}
		go func() {
			_, err := m.app.client.CreateSubmission(req)
			if err != nil {
				m.app.Toast("Submit error: " + err.Error())
				return
			}
			m.subTitleEd.SetText("")
			m.subURLEd.SetText("")
			m.subNoteEd.SetText("")
			m.app.Toast("Submitted for review!")
			m.app.explore.LoadSubmissions()
		}()
	}

	if m.fbCatBtn.Clicked(gtx) {
		m.fbCatIdx = (m.fbCatIdx + 1) % len(fbCategories)
	}
	if m.fbSendBtn.Clicked(gtx) {
		cat := fbCategories[m.fbCatIdx]
		msg := strings.TrimSpace(m.fbMsgEd.Text())
		go func() {
			if err := m.app.client.SubmitFeedback(cat, msg); err != nil {
				m.app.Toast("Feedback error: " + err.Error())
				return
			}
			m.fbMsgEd.SetText("")
			m.app.Toast("Feedback sent! Thank you.")
		}()
	}

	th := m.app.th
	return material.List(th.Mat, &m.list).Layout(gtx, 1, func(gtx layout.Context, _ int) layout.Dimensions {
		return layout.UniformInset(16).Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return th.Card(gtx, 16, func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, "Submit a Resource") }),
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.InputBox(gtx, &m.subTitleEd, "Title") }),
							layout.Rigid(layout.Spacer{Height: 8}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.InputBox(gtx, &m.subURLEd, "https://...") }),
							layout.Rigid(layout.Spacer{Height: 8}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.InputBox(gtx, &m.subNoteEd, "Why is it great? (optional)") }),
							layout.Rigid(layout.Spacer{Height: 8}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.SecondaryBtn(gtx, &m.subShelfBtn, "Shelf: "+data.Shelves[m.subShelfIdx].Name)
							}),
							layout.Rigid(layout.Spacer{Height: 6}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
										return th.SecondaryBtn(gtx, &m.subTypeBtn, "Type: "+types[m.subTypeIdx])
									}),
									layout.Rigid(layout.Spacer{Width: 8}.Layout),
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
										return th.SecondaryBtn(gtx, &m.subPriceBtn, "Price: "+prices[m.subPriceIdx])
									}),
								)
							}),
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.PrimaryBtn(gtx, &m.subSendBtn, "Submit Resource") }),
						)
					})
				}),
				layout.Rigid(layout.Spacer{Height: 14}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return th.Card(gtx, 16, func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, "Send Feedback") }),
							layout.Rigid(layout.Spacer{Height: 8}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.SecondaryBtn(gtx, &m.fbCatBtn, "Category: "+fbCategories[m.fbCatIdx])
							}),
							layout.Rigid(layout.Spacer{Height: 8}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.InputBox(gtx, &m.fbMsgEd, "Write your feedback (min 5 chars)...") }),
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.PrimaryBtn(gtx, &m.fbSendBtn, "Send Feedback") }),
						)
					})
				}),
			)
		})
	})
}

func (m *MoreScreen) LayoutPrograms(gtx layout.Context) layout.Dimensions {
	for i, p := range data.Programs {
		if m.progBtns[i].Clicked(gtx) {
			openExternal(m.app, p.URL)
		}
	}
	m.mu.Lock()
	issues := append([]api.GitHubIssue(nil), m.issues...)
	m.mu.Unlock()

	if len(m.issueBtns) < len(issues) {
		m.issueBtns = make([]widget.Clickable, len(issues))
	}
	for i := range issues {
		if m.issueBtns[i].Clicked(gtx) {
			openExternal(m.app, issues[i].URL)
		}
	}

	th := m.app.th
	total := len(data.Programs) + len(issues) + 1
	return material.List(th.Mat, &m.list).Layout(gtx, total, func(gtx layout.Context, idx int) layout.Dimensions {
		if idx == 0 {
			return layout.Inset{Top: 14, Bottom: 8, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.H1(gtx, "Open Source & Good First Issues")
			})
		}
		if idx <= len(data.Programs) {
			p := data.Programs[idx-1]
			return layout.Inset{Top: 5, Bottom: 5, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return m.progBtns[idx-1].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.Badge(gtx, fmt.Sprintf("%s · %s", p.Status, p.Stipend), th.P.SuccessSoft, th.P.Success)
							}),
							layout.Rigid(layout.Spacer{Height: 6}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, p.Title) }),
							layout.Rigid(layout.Spacer{Height: 4}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, p.Description) }),
							layout.Rigid(layout.Spacer{Height: 4}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, p.Timeline) }),
						)
					})
				})
			})
		}

		isIdx := idx - 1 - len(data.Programs)
		is := issues[isIdx]
		return layout.Inset{Top: 5, Bottom: 5, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return m.issueBtns[isIdx].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Badge(gtx, is.Repo, th.P.BrandSoft, th.P.BrandText) }),
						layout.Rigid(layout.Spacer{Height: 6}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Body(gtx, is.Title) }),
					)
				})
			})
		})
	})
}

func (m *MoreScreen) LayoutDeals(gtx layout.Context) layout.Dimensions {
	for i, c := range data.DealCategories {
		if m.dealCatBtns[i].Clicked(gtx) {
			m.dealCat = c
		}
	}
	if m.dealFreeBtn.Clicked(gtx) {
		m.dealFreeOnly = !m.dealFreeOnly
	}

	var filtered []data.StudentDeal
	for _, d := range data.StudentDeals {
		if m.dealCat != "All" && d.Category != m.dealCat {
			continue
		}
		if m.dealFreeOnly && !d.IsFree {
			continue
		}
		filtered = append(filtered, d)
	}
	if len(m.dealBtns) < len(filtered) {
		m.dealBtns = make([]widget.Clickable, len(filtered))
	}
	for i := range filtered {
		if m.dealBtns[i].Clicked(gtx) {
			openExternal(m.app, filtered[i].URL)
		}
	}

	th := m.app.th
	return material.List(th.Mat, &m.list).Layout(gtx, len(filtered)+1, func(gtx layout.Context, idx int) layout.Dimensions {
		if idx == 0 {
			return layout.Inset{Top: 14, Bottom: 8, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H1(gtx, "Student Deals") }),
					layout.Rigid(layout.Spacer{Height: 8}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Chip(gtx, &m.dealFreeBtn, "Free Only", m.dealFreeOnly)
					}),
					layout.Rigid(layout.Spacer{Height: 8}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.FlowWrap(gtx, 6, 6, len(data.DealCategories), func(gtx layout.Context, i int) layout.Dimensions {
							return th.Chip(gtx, &m.dealCatBtns[i], data.DealCategories[i], m.dealCat == data.DealCategories[i])
						})
					}),
				)
			})
		}
		d := filtered[idx-1]
		return layout.Inset{Top: 5, Bottom: 5, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return m.dealBtns[idx-1].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.Badge(gtx, fmt.Sprintf("%s · %s · %s", d.Provider, d.Badge, d.Region), th.P.BrandSoft, th.P.BrandText)
						}),
						layout.Rigid(layout.Spacer{Height: 6}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, d.Title) }),
						layout.Rigid(layout.Spacer{Height: 4}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, d.Summary) }),
					)
				})
			})
		})
	})
}

func (m *MoreScreen) LayoutAbout(gtx layout.Context) layout.Dimensions {
	th := m.app.th
	return material.List(th.Mat, &m.list).Layout(gtx, 1, func(gtx layout.Context, _ int) layout.Dimensions {
		return layout.UniformInset(16).Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return th.Card(gtx, 16, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H1(gtx, "About CampusHive") }),
					layout.Rigid(layout.Spacer{Height: 8}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Muted(gtx, "CampusHive curates learning resources, semester PYQs, hackathons, open-source programs, and campus tools for student engineers.")
					}),
					layout.Rigid(layout.Spacer{Height: 12}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, "9-Point Curation Rubric") }),
					layout.Rigid(layout.Spacer{Height: 4}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Muted(gtx, "Every resource is scored across Depth (0-3), Clarity (0-3), and Practicality (0-3).")
					}),
				)
			})
		})
	})
}
