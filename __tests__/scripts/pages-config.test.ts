import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import config from '../../next.config'

test('Pages keeps the TypeScript export settings and supplies the actual site path', () => {
  const workflow = readFileSync(join(process.cwd(), '.github/workflows/deploy.yml'), 'utf8')
  expect(workflow).not.toMatch(/^\s*static_site_generator:\s*['"]?next\b/m)
  expect(workflow).toContain('NEXT_PUBLIC_BASE_PATH: ${{ steps.pages.outputs.base_path }}')
  expect(config).toMatchObject({ output: 'export', trailingSlash: true })
})
