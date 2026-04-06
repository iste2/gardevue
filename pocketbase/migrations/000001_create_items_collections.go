package migrations

import (
	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tools/types"

	m "github.com/pocketbase/pocketbase/migrations"
)

func init() {
	m.Register(func(app core.App) error {
		// Find the users collection for relation fields.
		usersCollection, err := app.FindCollectionByNameOrId("users")
		if err != nil {
			return err
		}

		// Allow authenticated users to see other user profiles (needed for
		// owner name display in browse view).
		usersCollection.ViewRule = types.Pointer(`@request.auth.id != ""`)
		usersCollection.ListRule = types.Pointer(`@request.auth.id != ""`)
		if err := app.Save(usersCollection); err != nil {
			return err
		}

		// ── items collection ───────────────────────────────────────────────
		items := core.NewBaseCollection("items")

		items.Fields.Add(&core.FileField{
			Name:      "image",
			Required:  true,
			MaxSelect: 1,
			MaxSize:   10485760,
			MimeTypes: []string{"image/jpeg", "image/png", "image/webp", "image/heic"},
		})
		items.Fields.Add(&core.TextField{
			Name:     "description",
			Required: true,
			Max:      1000,
		})
		items.Fields.Add(&core.RelationField{
			Name:          "owner",
			Required:      true,
			MaxSelect:     1,
			CollectionId:  usersCollection.Id,
			CascadeDelete: true,
		})
		items.Fields.Add(&core.BoolField{
			Name: "public",
		})
		items.Fields.Add(&core.AutodateField{
			Name:     "created",
			OnCreate: true,
		})
		items.Fields.Add(&core.AutodateField{
			Name:     "updated",
			OnCreate: true,
			OnUpdate: true,
		})

		items.ListRule = types.Pointer(`owner = @request.auth.id || (public = true && @request.auth.id != "")`)
		items.ViewRule = types.Pointer(`owner = @request.auth.id || (public = true && @request.auth.id != "")`)
		items.CreateRule = types.Pointer(`@request.auth.id != "" && @request.body.owner = @request.auth.id`)
		items.UpdateRule = types.Pointer(`owner = @request.auth.id`)
		items.DeleteRule = types.Pointer(`owner = @request.auth.id`)

		items.AddIndex("idx_items_owner", false, "owner", "")
		items.AddIndex("idx_items_public", false, "public", "")

		if err := app.Save(items); err != nil {
			return err
		}

		// ── collections collection ─────────────────────────────────────────
		collections := core.NewBaseCollection("collections")

		collections.Fields.Add(&core.TextField{
			Name:     "name",
			Required: true,
			Max:      200,
		})
		collections.Fields.Add(&core.RelationField{
			Name:          "owner",
			Required:      true,
			MaxSelect:     1,
			CollectionId:  usersCollection.Id,
			CascadeDelete: true,
		})
		collections.Fields.Add(&core.AutodateField{
			Name:     "created",
			OnCreate: true,
		})
		collections.Fields.Add(&core.AutodateField{
			Name:     "updated",
			OnCreate: true,
			OnUpdate: true,
		})

		collections.ListRule = types.Pointer(`owner = @request.auth.id`)
		collections.ViewRule = types.Pointer(`owner = @request.auth.id`)
		collections.CreateRule = types.Pointer(`@request.auth.id != "" && @request.body.owner = @request.auth.id`)
		collections.UpdateRule = types.Pointer(`owner = @request.auth.id`)
		collections.DeleteRule = types.Pointer(`owner = @request.auth.id`)

		collections.AddIndex("idx_collections_owner", false, "owner", "")

		if err := app.Save(collections); err != nil {
			return err
		}

		// ── collection_items (join table) ──────────────────────────────────
		collectionItems := core.NewBaseCollection("collection_items")

		collectionItems.Fields.Add(&core.RelationField{
			Name:          "collection_ref",
			Required:      true,
			MaxSelect:     1,
			CollectionId:  collections.Id,
			CascadeDelete: true,
		})
		collectionItems.Fields.Add(&core.RelationField{
			Name:          "item",
			Required:      true,
			MaxSelect:     1,
			CollectionId:  items.Id,
			CascadeDelete: true,
		})
		collectionItems.Fields.Add(&core.AutodateField{
			Name:     "created",
			OnCreate: true,
		})

		collectionItems.ListRule = types.Pointer(`collection_ref.owner = @request.auth.id`)
		collectionItems.ViewRule = types.Pointer(`collection_ref.owner = @request.auth.id`)
		collectionItems.CreateRule = types.Pointer(`@request.auth.id != "" && @request.body.collection_ref.owner = @request.auth.id && (item.owner = @request.auth.id || item.public = true)`)
		collectionItems.UpdateRule = nil
		collectionItems.DeleteRule = types.Pointer(`collection_ref.owner = @request.auth.id`)

		collectionItems.AddIndex("idx_ci_unique", true, "collection_ref, item", "")

		if err := app.Save(collectionItems); err != nil {
			return err
		}

		return nil
	}, func(app core.App) error {
		// Down: delete in reverse dependency order.
		if ci, err := app.FindCollectionByNameOrId("collection_items"); err == nil {
			if err := app.Delete(ci); err != nil {
				return err
			}
		}
		if col, err := app.FindCollectionByNameOrId("collections"); err == nil {
			if err := app.Delete(col); err != nil {
				return err
			}
		}
		if items, err := app.FindCollectionByNameOrId("items"); err == nil {
			if err := app.Delete(items); err != nil {
				return err
			}
		}
		return nil
	})
}
