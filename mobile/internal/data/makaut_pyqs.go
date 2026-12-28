package data

import (
	_ "embed"
	"encoding/json"

	"campushive/mobile/internal/api"
)

//go:embed makaut-btech-pyqs.json
var makautPyqsRaw []byte

//go:embed hit-drive-pyqs.json
var hitDrivePyqsRaw []byte

// MakautPyqs holds all embedded MAKAUT B.Tech question papers.
var MakautPyqs []api.PyqPaper

// HitDrivePyqs holds all 680 official HIT question papers from the Google Drive archive.
var HitDrivePyqs []api.PyqPaper

func init() {
	_ = json.Unmarshal(makautPyqsRaw, &MakautPyqs)
	_ = json.Unmarshal(hitDrivePyqsRaw, &HitDrivePyqs)
}
