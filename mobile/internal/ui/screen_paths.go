package ui

import (
	"fmt"

	"campushive/mobile/internal/data"
	"gioui.org/font"
	"gioui.org/layout"
	"gioui.org/widget"
	"gioui.org/widget/material"
)

type PathsScreen struct {
	app  *App
	list widget.List

	resBtns map[string]*widget.Clickable
}

func NewPathsScreen(a *App) *PathsScreen {
	return &PathsScreen{
		app:     a,
		list:    widget.List{List: layout.List{Axis: layout.Vertical}},
		resBtns: make(map[string]*widget.Clickable),
	}
}

func (p *PathsScreen) btnFor(key string) *widget.Clickable {
	if b, ok := p.resBtns[key]; ok {
		return b
	}
	b := &widget.Clickable{}
	p.resBtns[key] = b
	return b
}

func (p *PathsScreen) Layout(gtx layout.Context) layout.Dimensions {
	for _, lp := range data.LearningPaths {
		for _, st := range lp.Steps {
			for _, slug := range st.ResourceSlugs {
				key := lp.Slug + ":" + slug
				if p.btnFor(key).Clicked(gtx) {
					if r, ok := data.ResourceBySlug(slug); ok {
						p.app.OpenResource(r)
					}
				}
			}
		}
	}

	th := p.app.th
	return material.List(th.Mat, &p.list).Layout(gtx, len(data.LearningPaths)+1, func(gtx layout.Context, idx int) layout.Dimensions {
		if idx == 0 {
			return layout.Inset{Top: 14, Bottom: 8, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.H1(gtx, "Learning Paths")
					}),
					layout.Rigid(layout.Spacer{Height: 4}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Muted(gtx, "Sequenced roadmaps from CS foundations to AI engineering.")
					}),
				)
			})
		}

		lp := data.LearningPaths[idx-1]
		return layout.Inset{Top: 6, Bottom: 8, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return th.Card(gtx, 16, func(gtx layout.Context) layout.Dimensions {
				children := []layout.FlexChild{
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Badge(gtx, fmt.Sprintf("%s · %s", lp.Duration, lp.Audience), th.P.BrandSoft, th.P.BrandText)
					}),
					layout.Rigid(layout.Spacer{Height: 8}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.H2(gtx, lp.Title)
					}),
					layout.Rigid(layout.Spacer{Height: 4}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Muted(gtx, lp.Subtitle)
					}),
					layout.Rigid(layout.Spacer{Height: 12}.Layout),
				}

				for _, st := range lp.Steps {
					step := st
					children = append(children,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.CardBg(gtx, 12, th.P.Surface2, th.P.Line, func(gtx layout.Context) layout.Dimensions {
								stepKids := []layout.FlexChild{
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										l := material.Body2(th.Mat, step.StepTitle)
										l.Color = th.P.Text
										l.Font.Weight = font.SemiBold
										return l.Layout(gtx)
									}),
									layout.Rigid(layout.Spacer{Height: 4}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.Caption(gtx, step.Description)
									}),
									layout.Rigid(layout.Spacer{Height: 8}.Layout),
								}
								for _, slug := range step.ResourceSlugs {
									sl := slug
									title := sl
									if r, ok := data.ResourceBySlug(sl); ok {
										title = r.Title
									}
									btn := p.btnFor(lp.Slug + ":" + sl)
									stepKids = append(stepKids,
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											return layout.Inset{Bottom: 6}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
												return th.SecondaryBtn(gtx, btn, title+" ->")
											})
										}),
									)
								}
								return layout.Flex{Axis: layout.Vertical}.Layout(gtx, stepKids...)
							})
						}),
						layout.Rigid(layout.Spacer{Height: 8}.Layout),
					)
				}

				return layout.Flex{Axis: layout.Vertical}.Layout(gtx, children...)
			})
		})
	})
}
