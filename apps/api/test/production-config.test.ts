import bcrypt from 'bcryptjs'
import { describe, expect, it } from 'vitest'
import {
  DEV_ADMIN_EMAIL,
  DEV_ADMIN_PASSWORD_HASH,
  DEV_REPORT_ENC_KEY,
  productionConfigProblems,
} from '../src/config.js'

function validEnv(): NodeJS.ProcessEnv {
  return {
    NODE_ENV: 'production',
    DATABASE_URL:
      'postgres://postgres.project:placeholder@aws-0-eu-central-1.pooler.supabase.com:5432/postgres?sslmode=require',
    REPORT_ENC_KEY: Buffer.alloc(32, 7).toString('base64'),
    SERVER_SECRET: 'a-long-production-only-secret-value',
    ADMIN_EMAIL: 'ops@lesua.example.org',
    ADMIN_PASSWORD_HASH: bcrypt.hashSync('a-long-production-passphrase', 4),
    COMMUNITY_WRITE_ENABLED: 'true',
    BINAWKEW_ROTATION: 'on',
    ALLOW_DRAFT_KNOWLEDGE: 'false',
  }
}

describe('production config guard', () => {
  it('accepts a complete production environment', () => {
    expect(productionConfigProblems(validEnv())).toEqual([])
  })

  it('names every missing required variable without printing values', () => {
    const env = validEnv()
    delete env.REPORT_ENC_KEY
    delete env.SERVER_SECRET
    delete env.ADMIN_EMAIL
    delete env.ADMIN_PASSWORD_HASH
    delete env.DATABASE_URL

    const problems = productionConfigProblems(env)
    for (const name of [
      'REPORT_ENC_KEY',
      'SERVER_SECRET',
      'ADMIN_EMAIL',
      'ADMIN_PASSWORD_HASH',
      'DATABASE_URL',
    ]) {
      expect(problems.some((problem) => problem.includes(name))).toBe(true)
    }
    expect(problems.join(' ')).not.toContain('placeholder@')
  })

  it('rejects the public dev report key, dev admin login and local database', () => {
    const env = validEnv()
    env.REPORT_ENC_KEY = DEV_REPORT_ENC_KEY
    env.ADMIN_EMAIL = DEV_ADMIN_EMAIL
    env.ADMIN_PASSWORD_HASH = DEV_ADMIN_PASSWORD_HASH
    env.DATABASE_URL = 'postgres://leswa:leswa@127.0.0.1:5432/leswa'

    const problems = productionConfigProblems(env).join(' ')
    expect(problems).toContain('REPORT_ENC_KEY')
    expect(problems).toContain('ADMIN_EMAIL')
    expect(problems).toContain('ADMIN_PASSWORD_HASH')
    expect(problems).toContain('DATABASE_URL')
  })

  it('rejects the e2e admin password hash', () => {
    const env = validEnv()
    env.ADMIN_EMAIL = 'admin@example.org'
    env.ADMIN_PASSWORD_HASH = bcrypt.hashSync('leswa-e2e-admin', 4)
    expect(productionConfigProblems(env).join(' ')).toContain('ADMIN_PASSWORD_HASH')
  })

  it('requires the three production switches to be explicit', () => {
    const env = validEnv()
    delete env.COMMUNITY_WRITE_ENABLED
    delete env.BINAWKEW_ROTATION
    delete env.ALLOW_DRAFT_KNOWLEDGE
    const problems = productionConfigProblems(env).join(' ')
    expect(problems).toContain('COMMUNITY_WRITE_ENABLED')
    expect(problems).toContain('BINAWKEW_ROTATION')
    expect(problems).toContain('ALLOW_DRAFT_KNOWLEDGE')
  })
})
