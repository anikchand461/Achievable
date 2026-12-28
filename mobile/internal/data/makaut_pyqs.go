package data

import (
	_ "embed"
	"encoding/json"

	"campushive/mobile/internal/api"
)

//go:embed makaut-btech-pyqs.json
var makautPyqsRaw []byte

// MakautPyqs holds all embedded MAKAUT B.Tech question papers.
var MakautPyqs []api.PyqPaper

func init() {
	_ = json.Unmarshal(makautPyqsRaw, &MakautPyqs)
}
