# Portfolio cave

The Projects dock and portfolio navigation lead into four connected rooms. Each room has HTML with a poster, links and readable copy even when scripting or WebGL is unavailable. The React client adds camera travel, water lettering and the playable table. The game and desk use local models. GitHub statistics come from the public contribution snapshot in `src/calendar.json`.

| URL | Source | Static entry |
| --- | --- | --- |
| /player-stats | About.tsx | index.html |
| /pinball | Pinball.tsx | pinball.html |
| /experience | Experience.tsx | experience.html |
| /contact | Contact.tsx | contact.html |

The main Next.js app rewrites these paths to `public/cave`. The cave owns its own document and mounts only on those pages. Its motion control shares the portfolio's session preference. The map link returns to the dock with the boat and keyboard focus in place.

## Editing

Use Node 24. From the repository root, run the following after changing the cave.

```sh
npm ci --prefix cave
npm run check --prefix cave
npm test
npm run lint
npm run build
```

The cave check typechecks the source, regenerates the four HTML documents and two JavaScript bundles in `public/cave`, then runs the scene and pinball tests. Commit the source and generated changes together. Fonts, posters, licences and CSS live in `public/cave`. The portfolio build serves these files directly and needs no second package install on Vercel.

## Browser checks

Open About from the home navigation. Try Bio, the TCG Shelf link and the cabinet controls. In Experience, select the internship title, Education, GitHub activity and Card case. Pass the pointer over the text, then try the same controls with Tab and Enter. Check that Escape restores focus. With motion paused, headings and controls should be readable immediately.

From Projects, enter the cave, play pinball and return to Projects. Confirm the boat is back at the cave dock. Repeat at a phone width and open Contact with scripts disabled. A browser that blocks clipboard access should still let the visitor select the email address.
