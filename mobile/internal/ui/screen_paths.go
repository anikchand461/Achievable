package ui

import (
	"fmt"
	"image"

	"campushive/mobile/internal/data"
	"gioui.org/font"
	"gioui.org/layout"
	"gioui.org/op"
	"gioui.org/op/clip"
	"gioui.org/op/paint"
	"gioui.org/unit"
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
	return th.List(gtx, &p.list, len(data.LearningPaths)+1, func(gtx layout.Context, idx int) layout.Dimensions {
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
		padBottom := unit.Dp(8)
		if idx == len(data.LearningPaths) {
			padBottom = dockClearance
		}
		return layout.Inset{Top: 6, Bottom: padBottom, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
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
					layout.Rigid(layout.Spacer{Height: 16}.Layout),
				}

				// Connected Vertical Timeline Rail
				for si, st := range lp.Steps {
					stepIdx := si
					step := st
					isLast := stepIdx == len(lp.Steps)-1

					children = append(children,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							// Record right content first so we know exact step height for the vertical rail line
							m := op.Record(gtx.Ops)
							contentGtx := gtx
							railW := gtx.Dp(32)
							contentGtx.Constraints.Max.X -= railW
							if contentGtx.Constraints.Max.X < 0 {
								contentGtx.Constraints.Max.X = 0
							}
							contentGtx.Constraints.Min.X = contentGtx.Constraints.Max.X

							stepKids := []layout.FlexChild{
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									l := material.Label(th.Mat, unit.Sp(14), step.StepTitle)
									l.Color = th.P.Text
									l.Font.Weight = font.SemiBold
									return l.Layout(gtx)
								}),
								layout.Rigid(layout.Spacer{Height: 4}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.Caption(gtx, step.Description)
								}),
								layout.Rigid(layout.Spacer{Height: 8}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.FlowWrap(gtx, 6, 6, len(step.ResourceSlugs), func(gtx layout.Context, ri int) layout.Dimensions {
										sl := step.ResourceSlugs[ri]
										title := sl
										if r, ok := data.ResourceBySlug(sl); ok {
											title = r.Title
										}
										btn := p.btnFor(lp.Slug + ":" + sl)
										return th.Chip(gtx, btn, title, false)
									})
								}),
							}
							if !isLast {
								stepKids = append(stepKids, layout.Rigid(layout.Spacer{Height: 16}.Layout))
							}
							cDims := layout.Flex{Axis: layout.Vertical}.Layout(contentGtx, stepKids...)
							cCall := m.Stop()

							// Draw timeline rail + circular node on the left
							nodeSz := gtx.Dp(24)
							nodeX := (railW - nodeSz) / 2
							if !isLast && cDims.Size.Y > nodeSz {
								lineW := gtx.Dp(2)
								lineX := railW/2 - lineW/2
								lineH := cDims.Size.Y - nodeSz
								off := op.Offset(image.Pt(lineX, nodeSz)).Push(gtx.Ops)
								fillBox(gtx, image.Pt(lineW, lineH), 1, hairlineBorder(th.P.Brand))
								off.Pop()
							}

							nodeOff := op.Offset(image.Pt(nodeX, 0)).Push(gtx.Ops)
							paint.FillShape(gtx.Ops, th.P.BrandSoft, clip.Ellipse{Max: image.Pt(nodeSz, nodeSz)}.Op(gtx.Ops))
							strokeBox(gtx, image.Pt(nodeSz, nodeSz), 12, th.P.Brand, 1.5)
							layout.Stack{Alignment: layout.Center}.Layout(
								layout.Context{Ops: gtx.Ops, Now: gtx.Now, Metric: gtx.Metric, Constraints: layout.Exact(image.Pt(nodeSz, nodeSz))},
								layout.Stacked(func(gtx layout.Context) layout.Dimensions {
									l := material.Caption(th.Mat, fmt.Sprintf("%d", stepIdx+1))
									l.Color = th.P.BrandText
									l.Font.Weight = font.Bold
									return l.Layout(gtx)
								}),
							)
							nodeOff.Pop()

							cOff := op.Offset(image.Pt(railW, 0)).Push(gtx.Ops)
							cCall.Add(gtx.Ops)
							cOff.Pop()

							return layout.Dimensions{Size: image.Pt(gtx.Constraints.Max.X, cDims.Size.Y)}
						}),
					)
				}

				return layout.Flex{Axis: layout.Vertical}.Layout(gtx, children...)
			})
		})
	})
}
