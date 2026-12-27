package ui

import (
	"fmt"
	"image"
	"math/rand"
	"time"

	"gioui.org/font"
	"gioui.org/io/event"
	"gioui.org/io/key"
	"gioui.org/io/pointer"
	"gioui.org/layout"
	"gioui.org/op"
	"gioui.org/op/clip"
	"gioui.org/unit"
	"gioui.org/widget/material"
)

type cactus struct {
	x      float32 // normalized [0..1.3]
	w      float32 // normalized width
	h      float32 // normalized height
	double bool
}

// MiniGame is a 60fps Chrome-Dinosaur-style endless runner shown during
// backend cold starts and in the Break Zone.
type MiniGame struct {
	dinoY    float32 // height above ground (0 = on ground, >0 = in air)
	velY     float32
	cacti    []cactus
	groundX  float32
	score    int
	distAcc  float32
	best     int
	started  bool
	gameOver bool
	lastTick time.Time
	rng      *rand.Rand
}

func NewMiniGame() *MiniGame {
	rng := rand.New(rand.NewSource(time.Now().UnixNano()))
	g := &MiniGame{
		rng:      rng,
		lastTick: time.Now(),
	}
	g.reset(false)
	return g
}

func (g *MiniGame) reset(startNow bool) {
	g.dinoY = 0
	g.velY = 0
	if startNow {
		g.velY = 1.65
	}
	g.score = 0
	g.distAcc = 0
	g.started = startNow
	g.gameOver = false
	g.cacti = []cactus{
		{x: 0.92, w: 0.045, h: 0.19, double: false},
		{x: 1.48, w: 0.068, h: 0.16, double: true},
	}
}

func (g *MiniGame) jump() {
	if g.gameOver {
		g.reset(true)
		return
	}
	if !g.started {
		g.started = true
	}
	if g.dinoY <= 0.005 {
		g.velY = 1.72
	}
}

func (g *MiniGame) step(now time.Time) {
	dt := float32(now.Sub(g.lastTick).Seconds())
	if dt > 0.05 {
		dt = 0.05
	}
	g.lastTick = now
	if !g.started || g.gameOver {
		return
	}

	const gravity = 5.4
	speed := float32(0.55) + float32(minInt(g.score, 500))*0.0005

	g.dinoY += g.velY * dt
	g.velY -= gravity * dt
	if g.dinoY <= 0 {
		g.dinoY = 0
		g.velY = 0
	}

	g.groundX += speed * dt
	if g.groundX > 1 {
		g.groundX -= 1
	}

	g.distAcc += speed * dt * 26
	if g.distAcc >= 1 {
		pts := int(g.distAcc)
		g.score += pts
		g.distAcc -= float32(pts)
		if g.score > g.best {
			g.best = g.score
		}
	}

	const dinoX = float32(0.16)
	const dinoW = float32(0.075)
	const dinoH = float32(0.20)

	for i := range g.cacti {
		c := &g.cacti[i]
		c.x -= speed * dt

		// Forgiving AABB collision
		if dinoX+dinoW*0.78 > c.x && dinoX+dinoW*0.18 < c.x+c.w {
			if g.dinoY < c.h*0.85 {
				g.gameOver = true
				return
			}
		}

		if c.x < -0.15 {
			maxX := float32(0.85)
			for _, other := range g.cacti {
				if other.x > maxX {
					maxX = other.x
				}
			}
			dbl := g.rng.Float32() > 0.55
			cw := float32(0.045)
			ch := float32(0.17) + g.rng.Float32()*0.06
			if dbl {
				cw = 0.072
				ch = 0.15 + g.rng.Float32()*0.05
			}
			c.x = maxX + 0.48 + g.rng.Float32()*0.28
			c.w = cw
			c.h = ch
			c.double = dbl
		}
	}
}

func minInt(a, b int) int {
	if a < b {
		return a
	}
	return b
}

func (g *MiniGame) Layout(gtx layout.Context, th *Theme) layout.Dimensions {
	g.step(gtx.Now)
	gtx.Execute(op.InvalidateCmd{At: gtx.Now.Add(16 * time.Millisecond)})

	return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
		return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						l := material.Body2(th.Mat, fmt.Sprintf("Dino Run · %04d", g.score))
						l.Color = th.P.Text
						l.Font.Weight = font.Bold
						return l.Layout(gtx)
					}),
					layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return layout.Dimensions{} }),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Badge(gtx, fmt.Sprintf("HI %04d", g.best), th.P.BrandSoft, th.P.BrandText)
					}),
				)
			}),
			layout.Rigid(layout.Spacer{Height: 10}.Layout),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				w := gtx.Constraints.Max.X
				h := gtx.Dp(200)
				arena := image.Pt(w, h)

				fillBox(gtx, arena, 12, th.P.Surface2)
				strokeBox(gtx, arena, 12, th.P.Line, 1)

				cl := clip.RRect{Rect: image.Rectangle{Max: arena}, NE: 12, NW: 12, SE: 12, SW: 12}.Push(gtx.Ops)
				event.Op(gtx.Ops, g)
				for {
					ev, ok := gtx.Event(
						pointer.Filter{Target: g, Kinds: pointer.Press},
						key.Filter{Name: key.NameSpace},
						key.Filter{Name: key.NameUpArrow},
					)
					if !ok {
						break
					}
					switch e := ev.(type) {
					case pointer.Event:
						if e.Kind == pointer.Press {
							g.jump()
						}
					case key.Event:
						if e.State == key.Press {
							g.jump()
						}
					}
				}

				groundY := int(0.80 * float32(h))

				// Scrolling clouds
				cloudCol := th.P.Line
				cloudCol.A = 120
				for ci := 0; ci < 3; ci++ {
					cx := int(((1.2 - g.groundX*0.35 + float32(ci)*0.38) * float32(w))) % (w + gtx.Dp(60))
					if cx < -gtx.Dp(40) {
						cx += w + gtx.Dp(60)
					}
					cy := gtx.Dp(unit.Dp(24 + ci*18))
					off := op.Offset(image.Pt(cx, cy)).Push(gtx.Ops)
					fillBox(gtx, image.Pt(gtx.Dp(34), gtx.Dp(10)), 5, cloudCol)
					off.Pop()
				}

				// Ground line + scrolling pebbles
				offG := op.Offset(image.Pt(0, groundY)).Push(gtx.Ops)
				fillBox(gtx, image.Pt(w, gtx.Dp(1.5)), 0, th.P.Muted)
				offG.Pop()

				for pi := 0; pi < 10; pi++ {
					px := int(((float32(pi)*0.12 - g.groundX) * float32(w))) % w
					if px < 0 {
						px += w
					}
					py := groundY + gtx.Dp(unit.Dp(5+(pi%3)*4))
					offP := op.Offset(image.Pt(px, py)).Push(gtx.Ops)
					fillBox(gtx, image.Pt(gtx.Dp(unit.Dp(6+(pi%2)*5)), gtx.Dp(2)), 1, th.P.Faint)
					offP.Pop()
				}

				// Draw cacti obstacles
				for _, c := range g.cacti {
					cx := int(c.x * float32(w))
					cw := int(c.w * float32(w))
					ch := int(c.h * float32(h))
					cy := groundY - ch
					drawCactus := func(x, y, bw, bh int) {
						stemW := bw * 45 / 100
						if stemW < gtx.Dp(6) {
							stemW = gtx.Dp(6)
						}
						stemX := x + (bw-stemW)/2
						off := op.Offset(image.Pt(stemX, y)).Push(gtx.Ops)
						fillBox(gtx, image.Pt(stemW, bh), 3, th.P.Success)
						off.Pop()
						// Left & right cactus arms
						armW := stemW * 65 / 100
						if armW < gtx.Dp(3) {
							armW = gtx.Dp(3)
						}
						offL := op.Offset(image.Pt(x, y+bh*30/100)).Push(gtx.Ops)
						fillBox(gtx, image.Pt(bw/2, armW), 2, th.P.Success)
						offL.Pop()
						offR := op.Offset(image.Pt(stemX, y+bh*45/100)).Push(gtx.Ops)
						fillBox(gtx, image.Pt(bw/2, armW), 2, th.P.Success)
						offR.Pop()
					}
					if c.double {
						half := cw / 2
						drawCactus(cx, cy, half, ch)
						drawCactus(cx+half+gtx.Dp(2), cy+ch/6, half, ch*5/6)
					} else {
						drawCactus(cx, cy, cw, ch)
					}
				}

				// Draw pixel-style Dino
				dx := int(0.16 * float32(w))
				dinoHpx := int(0.20 * float32(h))
				dinoWpx := int(0.075 * float32(w))
				if dinoWpx < gtx.Dp(22) {
					dinoWpx = gtx.Dp(22)
				}
				dy := groundY - dinoHpx - int(g.dinoY*float32(h))
				dinoCol := th.P.Text
				if g.gameOver {
					dinoCol = th.P.Danger
				}

				// Head
				offHead := op.Offset(image.Pt(dx+dinoWpx*35/100, dy)).Push(gtx.Ops)
				fillBox(gtx, image.Pt(dinoWpx*65/100, dinoHpx*36/100), 3, dinoCol)
				offHead.Pop()
				// Eye
				offEye := op.Offset(image.Pt(dx+dinoWpx*54/100, dy+dinoHpx*10/100)).Push(gtx.Ops)
				fillBox(gtx, image.Pt(gtx.Dp(3), gtx.Dp(3)), 1, th.P.Surface2)
				offEye.Pop()
				// Torso + Tail
				offBody := op.Offset(image.Pt(dx+dinoWpx*12/100, dy+dinoHpx*34/100)).Push(gtx.Ops)
				fillBox(gtx, image.Pt(dinoWpx*58/100, dinoHpx*42/100), 3, dinoCol)
				offBody.Pop()
				offTail := op.Offset(image.Pt(dx, dy+dinoHpx*42/100)).Push(gtx.Ops)
				fillBox(gtx, image.Pt(dinoWpx*22/100, dinoHpx*22/100), 2, dinoCol)
				offTail.Pop()

				// Alternating running legs
				legStep := g.started && !g.gameOver && g.dinoY <= 0.01 && (g.score/2)%2 == 0
				l1H, l2H := dinoHpx*24/100, dinoHpx*24/100
				if legStep {
					l2H = dinoHpx * 14 / 100
				} else if g.started && !g.gameOver && g.dinoY <= 0.01 {
					l1H = dinoHpx * 14 / 100
				}
				offL1 := op.Offset(image.Pt(dx+dinoWpx*20/100, dy+dinoHpx*76/100)).Push(gtx.Ops)
				fillBox(gtx, image.Pt(gtx.Dp(4), l1H), 1, dinoCol)
				offL1.Pop()
				offL2 := op.Offset(image.Pt(dx+dinoWpx*50/100, dy+dinoHpx*76/100)).Push(gtx.Ops)
				fillBox(gtx, image.Pt(gtx.Dp(4), l2H), 1, dinoCol)
				offL2.Pop()

				// Compact non-stretching centered prompt pill at top-center
				if !g.started || g.gameOver {
					msg := "Tap or Space to jump!"
					fg := th.P.Text
					if g.gameOver {
						msg = fmt.Sprintf("Game Over (%d) · Tap to retry", g.score)
						fg = th.P.Danger
					}
					bg := th.P.Bg
					bg.A = 225
					layout.N.Layout(
						layout.Context{Ops: gtx.Ops, Now: gtx.Now, Metric: gtx.Metric, Constraints: layout.Constraints{Max: arena}},
						func(gtx layout.Context) layout.Dimensions {
							return layout.Inset{Top: 14}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
								gtx.Constraints.Min = image.Point{}
								return layout.Background{}.Layout(gtx,
									func(gtx layout.Context) layout.Dimensions {
										fillBox(gtx, gtx.Constraints.Min, 14, bg)
										strokeBox(gtx, gtx.Constraints.Min, 14, th.P.Line, 1)
										return layout.Dimensions{Size: gtx.Constraints.Min}
									},
									func(gtx layout.Context) layout.Dimensions {
										return layout.Inset{Top: 6, Bottom: 6, Left: 12, Right: 12}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
											l := material.Caption(th.Mat, msg)
											l.Color = fg
											l.Font.Weight = font.SemiBold
											return l.Layout(gtx)
										})
									},
								)
							})
						},
					)
				}

				cl.Pop()
				return layout.Dimensions{Size: arena}
			}),
		)
	})
}
