import { assetPath } from '@/lib/assetPath'
import { readArticle } from '@/lib/post-64-articles'
import styles from './PublicPage.module.css'

// WordPress shows its own copy of the site footer inside these page bodies,
// just above the site footer. The port rebuilt the pages as components, so
// render the captured section with the Divi rules that page used for it, inside
// WordPress's own wrappers: Divi sizes its columns only under `.et_pb_gutters3`
// (without it the three columns stacked into one), and the section's button
// rules start from `#page-container` (without it "Managed By FreeForCharity.org"
// was white text on a near-white button).
export function FooterCopy({ id }: { id: string }) {
  return (
    <div className={styles.page}>
      <link rel="stylesheet" href={assetPath('/post-64/divi-modules.min.css')} />
      <link rel="stylesheet" href={assetPath('/post-64/layout.min.css')} />
      <link rel="stylesheet" href={assetPath('/post-64/' + id + '.min.css')} />
      <div className={'post-source page-' + id}>
        <div id="page-container">
          <div className="et-l et-l--post">
            <div
              className="et_builder_inner_content et_pb_gutters3"
              dangerouslySetInnerHTML={{ __html: readArticle(id) }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
