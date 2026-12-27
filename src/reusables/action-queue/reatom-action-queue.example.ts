import { action, atom, computed, take, wrap } from '@reatom/core'

import { reatomActionQueue } from './reatom-action-queue'

// --- Upload files one by one ---

const uploads = reatomActionQueue('uploads')

const upload = action(
  (file: File) =>
    uploads.add(file.name, async (signal) => {
      const response = await wrap(
        fetch(`/api/files/${encodeURIComponent(file.name)}`, {
          method: 'PUT',
          body: file,
          signal, // stops the request, not only the job
        }),
      )
      if (!response.ok) throw new Error(`Not saved: ${response.status}`)
    }),
  'upload',
)

const progress = computed(() => {
  const jobs = uploads.jobs()
  const ended = jobs.filter(
    (job) => job.status() !== 'pending' && job.status() !== 'running',
  )
  return `${ended.length} of ${jobs.length}`
}, 'progress')

progress.subscribe((text) => console.log(text))
upload(new File(['a'], 'a.txt'))
upload(new File(['b'], 'b.txt')).abort() // never starts

// --- Steps that need the step before them ---

const setup = reatomActionQueue({ name: 'setup', stopOnError: true })
const projectId = atom('', 'projectId')

const createProject = action(async () => {
  setup.add('Create the project', async (signal) => {
    const response = await wrap(
      fetch('/api/projects', { method: 'POST', signal }),
    )
    if (!response.ok) throw new Error(`Not created: ${response.status}`)
    projectId.set(await wrap(response.text()))
  })
  const invite = setup.add('Invite the team', async (signal) => {
    const response = await wrap(
      fetch(`/api/projects/${projectId()}/invites`, { method: 'POST', signal }),
    )
    if (!response.ok) throw new Error(`Not invited: ${response.status}`)
  })

  // `take` waits for the next change: the start of another step or the end.
  while (setup.current() !== null) await wrap(take(setup.current))
  return invite.status() === 'complete'
}, 'createProject')

createProject().catch((error) => console.log(error))
