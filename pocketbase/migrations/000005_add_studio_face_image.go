package migrations

import (
	"github.com/pocketbase/pocketbase/core"

	m "github.com/pocketbase/pocketbase/migrations"
)

func init() {
	m.Register(func(app core.App) error {
		models, err := app.FindCollectionByNameOrId("models")
		if err != nil {
			return err
		}

		models.Fields.Add(&core.FileField{
			Name:      "studio_face_image",
			Required:  false,
			MaxSelect: 1,
			MaxSize:   10485760,
			MimeTypes: []string{"image/jpeg", "image/png", "image/webp"},
		})

		return app.Save(models)
	}, func(app core.App) error {
		models, err := app.FindCollectionByNameOrId("models")
		if err != nil {
			return err
		}

		models.Fields.RemoveByName("studio_face_image")

		return app.Save(models)
	})
}
