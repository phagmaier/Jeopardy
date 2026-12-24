import { createBuilder } from 'vite'
import type { TestProject } from 'vitest/node'

async function buildOnline() {
  const builder = await createBuilder({ root: 'online', logLevel: 'error' })
  await builder.buildApp()
}

export default async function setup(project: TestProject) {
  await buildOnline()
  project.onTestsRerun(buildOnline)
}
