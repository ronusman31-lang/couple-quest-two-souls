# Couple Quest: The Two Souls — Android starter prototype

## Included gameplay
- 3D anime-inspired enchanted forest scene (Three.js)
- Mobile virtual joystick; keyboard WASD for desktop testing
- First-person / third-person camera toggle
- Attack button and simple slime enemies with health
- Collectible soul crystals
- Firebase Realtime Database position sync scaffold for two players
- PWA manifest and service worker for packaging

## Important: this is a starter prototype
The current co-op scaffold synchronizes player positions when Firebase is configured. It does not yet synchronize enemy health, collected crystals, player health, combat events, or authoritative game state. It is a prototype, not a finished production multiplayer game.

## A. Configure Firebase for online co-op
1. Visit https://console.firebase.google.com/ and create a project.
2. Add a Web App and copy its config.
3. In Realtime Database, create a database.
4. Replace the `PASTE_...` values in `app.js` with your Firebase web config.
5. Deploy the project to an HTTPS host (Replit, GitHub Pages, Netlify, etc.).
6. Open the same published URL on both phones. Player 1 leaves room code blank to create; Player 2 enters the shown 6-digit code.
7. For a private development test only, temporary open rules can be used:
{
  "rules": {
    "cqRooms": {
      "$room": {
        ".read": true,
        ".write": true
      }
    }
  }
}
WARNING: These rules are insecure and must NOT be used for public release. Before public sharing, add Firebase Authentication, validate room membership, restrict each player to their own record, validate coordinates/rates, and add cleanup/expiry for old rooms.

## B. Publish and make Android APK
1. Host all files (`index.html`, `app.js`, `manifest.webmanifest`, `sw.js`) at an HTTPS URL.
2. Test the published URL on both phones before packaging.
3. Open https://www.pwabuilder.com/ in Chrome.
4. Enter the HTTPS URL and follow its Android package workflow.
5. Download the generated signed APK/package when available. Follow current signing instructions.
6. Install on both Android phones. Android may require allowing installs from the browser/files app.
7. Share the APK privately with your partner.

PWABuilder packaging options can change. A signed APK is needed for direct installation; Play Store distribution generally uses a signed Android App Bundle and store requirements.

## C. Controls
- Left virtual joystick: move
- CAM SWITCH: switch between third-person and first-person
- ATTACK: attack nearby slime
- Desktop testing: WASD to move

## D. Next development milestones
1. Authenticate both players and secure room membership.
2. Synchronize enemies, damage, crystal pickups, and quest progress.
3. Add camera look controls, sword animation, sound, character selection.
4. Expand map, quests, boss fights, inventory, save/load.
