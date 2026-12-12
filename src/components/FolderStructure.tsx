// The folder tree in the middle of the home page. To change the links, edit TREE: a folder with an href is
// a link itself, a folder with kids is a heading for the links under it. Styles: .folder-structure in globals.css.

import Link from "next/link"

type Leaf = { name: string; href: string }
type Folder = { name: string; href?: string; kids?: Leaf[] }

const ROOT = "dmarz/"

const TREE: Folder[] = [
  { name: "about/", href: "/about" },
  {
    name: "socials/",
    kids: [
      { name: "x", href: "https://x.com/DistributedMarz" },
      { name: "instagram", href: "https://www.instagram.com/dmarzzzzzz/" },
      { name: "github", href: "https://github.com/dmarzzz" },
    ],
  },
  { name: "writings/", href: "https://writings.dmarz.xyz" },
  { name: "visual/", href: "https://visual.dmarz.xyz" },
  { name: "talks/", href: "/talks" },
  { name: "contact/", href: "https://hi.dmarz.xyz/contact" },
]

function FolderName({ name, href }: Folder) {
  if (!href) return <span>{name}</span>
  // pages of this site go through the router; his other sites open in the same tab
  return href.startsWith("/") ? <Link href={href}>{name}</Link> : <a href={href}>{name}</a>
}

const FolderStructure = () => (
  <nav className="folder-structure" aria-label="pages">
    <span>{ROOT}</span>
    <ul>
      {TREE.map((folder) => (
        <li key={folder.name}>
          <FolderName {...folder} />
          {folder.kids && (
            <ul>
              {folder.kids.map((leaf) => (
                <li key={leaf.name}>
                  <a href={leaf.href} target="_blank" rel="noopener noreferrer">
                    <span aria-hidden="true">🔗 </span>
                    {leaf.name}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  </nav>
)

export default FolderStructure
