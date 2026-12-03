# zingirapesa.com site code

Code behind zingirapesa.com (WordPress on HostPinnacle).

## What is here

| Folder | What it holds | Where it lives on the site |
| --- | --- | --- |
| `wpcode/header.html` | Site-wide CSS and code added to every page `<head>` | WPCode › Header & Footer › Header |
| `wpcode/body.html` | Code added right after `<body>` | WPCode › Header & Footer › Body |
| `wpcode/footer.html` | Site-wide scripts added before `</body>` | WPCode › Header & Footer › Footer |
| `pages/` | Each page and post as the site renders it, plus `index.json` (IDs, links, titles) | Pages (built with Pagelayer / Pentarch Live Edit) |

The `wpcode` files are exact copies of the live settings (checked by SHA-256 against the site).
Page files are the rendered page content, for reference and review.

Related: the My Canopy mentorship platform plugin is in [Carolnjue/zingira-canopy](https://github.com/Carolnjue/zingira-canopy).

## Changes

Site-wide fixes are added to `wpcode/header.html` as marked blocks, for example
`<!-- ZP-HERO-FIT START --> … <!-- ZP-HERO-FIT END -->` (home hero layout on phones and tablets) and `ZP-TOUCH-FIX` (clean service cards on phones).
