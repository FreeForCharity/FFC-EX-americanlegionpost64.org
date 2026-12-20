import { createRequire } from 'module'
import path from 'path'

const requireScript = createRequire(path.join(process.cwd(), 'package.json'))
const { pageContent, visibleText } = requireScript('./scripts/post-64-search-index.cjs')

describe('Post 64 search index text', () => {
  it('keeps visible text and decodes entities', () => {
    expect(visibleText('<p>Fish&nbsp;&amp; Chips</p><p>Veteran&#8217;s Day</p>')).toBe(
      'Fish & Chips Veteran’s Day'
    )
  })

  it('leaves out scripts, hidden elements, the blog sidebar and post sliders', () => {
    const html =
      '<p>Kept</p><script>var x = "script"</script><div hidden>hidden</div>' +
      '<span aria-hidden="true">decorative</span><aside id="sidebar"><p>Recent posts</p></aside>' +
      '<div class="et_pb_module et_pb_post_slider et_pb_post_slider_0"><h2>Other post</h2></div>' +
      '<details class="post-transcript"><summary>Transcript</summary><p>Image words</p></details>'
    expect(visibleText(html, '5')).toBe('Kept Transcript Image words')
  })

  it("leaves out other posts' articles on a listing page but keeps the page's own", () => {
    const html =
      '<article class="et_pb_post post-5 page"><p>Own</p></article>' +
      '<article class="et_pb_post post-6 post"><p>Listed</p></article>'
    expect(visibleText(html, '5')).toBe('Own')
  })

  it('reads only the WordPress body of an exported page', () => {
    const html =
      '<header>Menu</header><main><div class="post-source page-id-5"><div id="page-container">' +
      '<div id="et-main-area"><article class="post-5"><p>Body <br>text</p></article></div>' +
      '<div class="post-wordpress-form"></div></div></div>' +
      '<section><h2>Upcoming events</h2></section></main><footer>Footer</footer>'
    expect(pageContent(html, 5)).toBe('Body text')
  })

  it("reads a React page's main content without its section links", () => {
    const html =
      '<header>Menu</header><main><nav><a href="#work">Our work</a></nav>' +
      '<section><h1>Who We Are</h1><p>Veterans helping veterans.</p></section></main><footer>F</footer>'
    expect(pageContent(html, 7)).toBe('Who We Are Veterans helping veterans.')
  })
})
