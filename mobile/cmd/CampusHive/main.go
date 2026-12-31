package main

import (
	"log"
	"os"
	"runtime"

	"campushive/mobile/internal/platform"
	"campushive/mobile/internal/ui"
	"gioui.org/app"
	"gioui.org/op"
	"gioui.org/unit"
)

func main() {
	go func() {
		w := new(app.Window)
		opts := []app.Option{
			app.Title("CampusHive"),
		}
		if runtime.GOOS != "android" {
			opts = append(opts, app.Size(unit.Dp(412), unit.Dp(860)))
		}
		w.Option(opts...)
		if err := run(w); err != nil {
			log.Fatal(err)
		}
		os.Exit(0)
	}()
	app.Main()
}

func run(w *app.Window) error {
	application := ui.NewApp(w)
	var ops op.Ops
	for {
		ev := w.Event()
		platform.HandleWindowEvent(ev)
		switch e := ev.(type) {
		case app.DestroyEvent:
			return e.Err
		case app.ConfigEvent:
			if e.Config.Focused {
				application.CheckPendingDeepLink()
				w.Invalidate()
			}
		case app.ViewEvent:
			application.CheckPendingDeepLink()
			w.Invalidate()
		case app.FrameEvent:
			gtx := app.NewContext(&ops, e)
			application.Layout(gtx, e.Insets)
			e.Frame(gtx.Ops)
		}
	}
}
