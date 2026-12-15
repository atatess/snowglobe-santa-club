import { getHookByToken, getRun, resumeHook, start } from 'workflow/api'
import { access } from '../../../workflows/access'
import { accessHandler } from '../../../lib/access-service'
export const maxDuration = 30
export const POST = accessHandler({ getHookByToken, getRun, resumeHook, start, access })
