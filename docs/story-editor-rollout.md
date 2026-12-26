<!-- coderabbit-ai-generated:v1 -->

# Story editor rollout

The Home Stories tray and the Story tile in Create Studio open the same editor. Existing stories with a single text overlay still use the previous viewer. New stories store the scene in the existing overlay field and reference uploaded media by ID.

Drafts are saved in IndexedDB for the signed-in account on this device. The editor includes a built-in emoji, sticker and GIF pack and accepts uploaded images and GIFs. It does not use a third-party GIF service. Crops and rotations are applied by the viewer to the original media.

## Release order

1. Start with an isolated D1 database that uses the current schema. Apply `worker-source/migrations/0004_story_editor.sql`. It adds a default audience to existing stories and creates tables for sticker media and responses.
2. Preview the updated API Worker and the web Worker against that upgraded schema. With two accounts, verify an existing story, a Story Editor publication, a restricted media URL, a response to a poll, and a GIF reply in the inbox. Confirm that the notification opens the correct conversation.
<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:297938959d671153635423d5b1e63c3b35dfdf3156ecb4bcdb69e598249641c8 -->

3. Apply the migration to production before deploying either Worker. First deploy the updated web Worker with the previous frontend assets so media audience checks take effect before the API can accept restricted stories. Then deploy the API Worker, followed by the new editor assets. The web Worker and API both check story audience when serving media.

<!-- /coderabbit-ai-generated:v1 -->
4. Verify the production shell references the new story bundle and that the authenticated editor can publish and load a synthetic story with the intended audience.

The migration is additive. If the Workers need to be reverted, keep the migration and pause new story publishing until the audience enforcement and new viewer can ship together. An older web Worker can serve a restricted story's original media without its audience check, so rollback must retain the updated media authorization or temporarily disable story media delivery.
