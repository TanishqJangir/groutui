<a href="https://groutui.com"><img src="src/app/opengraph-image.jpg" alt="Grout UI. React components people want to touch." width="100%"></a>

<p align="center">
  Animated React components, backgrounds, sections and whole landing pages.<br>
  Copy the code into your project and make it yours.
</p>

<p align="center">
  <a href="https://groutui.com"><b>Website</b></a> ·
  <a href="https://groutui.com/component">Components</a> ·
  <a href="https://groutui.com/background">Backgrounds</a> ·
  <a href="https://groutui.com/section">Sections</a> ·
  <a href="https://groutui.com/landing-page">Landing pages</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/groutui"><img src="https://img.shields.io/npm/v/groutui?label=groutui&color=6a4bb0" alt="The groutui package on npm"></a>
</p>

## Add one to your project

Pick something on [groutui.com](https://groutui.com), then run its command in your project's folder:

```bash
npx groutui@latest add earthrise
```

| Package manager | Command |
| --- | --- |
| npm | `npx groutui@latest add earthrise` |
| pnpm | `pnpm dlx groutui@latest add earthrise` |
| bun | `bunx groutui@latest add earthrise` |
| Yarn | `npx groutui@latest add earthrise` |

Then use it like any component you wrote yourself:

```tsx
import { Earthrise } from "@/components/ui/earthrise";

export default function Page() {
  return (
    <Earthrise className="min-h-dvh px-6 pt-24 text-center">
      <h1 className="text-7xl font-medium tracking-tight">
        Your headline
      </h1>
    </Earthrise>
  );
}
```

The command

- puts the code in `components/ui` and the pictures it needs in `public`,
- installs the packages it needs with the package manager your project already uses,
- asks before it replaces a file you have changed.

You need React and Tailwind CSS v4. Anything more is listed on the component's page. If you would rather not run a command, copy the code from the same page.

## What is inside

<a href="https://groutui.com/background"><img src=".github/backgrounds.jpg" alt="Six of the backgrounds: Dawn Meadow, Earthrise, Glass Loop, Blossom Pond, Loose Thread and Star Falls" width="100%"></a>

| | |
| --- | --- |
| [**Components**](https://groutui.com/component) | Banners, cards, charts, effects and 3D pieces you can turn and drag |
| [**Backgrounds**](https://groutui.com/background) | Space, water, nature, glass, paper, pixel art and more |
| [**Sections**](https://groutui.com/section) | Heroes, process sections and footers |
| [**Landing pages**](https://groutui.com/landing-page) | Whole pages, ready for your own words |

## Run the site locally

```bash
git clone https://github.com/TanishqJangir/groutui.git
cd groutui
npm install
npm run dev
```

Open [localhost:3000](http://localhost:3000). No environment variables are needed: without the payment keys, only the sponsor checkout is off.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the site |
| `npm run build` | Builds it for production |
| `npm run lint` | Checks the code |
| `npm test` | Runs the tests |

### Where things are

```
src/registry/ui         the components themselves
src/registry/metadata   what each one's page says about it
src/registry/previews.tsx   the live demos
src/features            the library, the homepage and the sponsor page
cli                     the groutui command
```

The steps for adding a component are at the top of the list in [`src/registry/index.ts`](src/registry/index.ts).

## License

The code is under the [MIT license](LICENSE), for personal and commercial work alike. The pictures, characters and names in the demos are not part of it, so use your own.

## Help out

Found a bug, or have an idea? [Open an issue](https://github.com/TanishqJangir/groutui/issues).

If Grout UI saved you some time, you can [buy me a coffee](https://buymeacoffee.com/tanishqjangir) or [sponsor it](https://groutui.com/sponsor).
