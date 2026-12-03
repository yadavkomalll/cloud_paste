import {
  ArrowRight,
  Clock,
  Code2,
  KeyRound,
  Link2,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import CodeViewer from '../components/CodeViewer'

const PREVIEW_SAMPLES = [
  {
    id: 'javascript',
    label: 'API Route (JS)',
    language: 'javascript',
    expiration: '24 hours',
    code: `import express from 'express'

export async function getSnippet(req, res) {
  const { id } = req.params
  const snippet = await snippetService.findActiveById(id)

  if (!snippet) {
    return res.status(404).json({ success: false })
  }

  return res.json({ success: true, data: snippet })
}`,
  },
  {
    id: 'bash',
    label: 'K8s Debug (Bash)',
    language: 'bash',
    expiration: '1 hour',
    code: `#!/usr/bin/env bash
set -euo pipefail

# Inspect failing pods across production namespace
kubectl get pods -n production --field-selector=status.phase!=Running
kubectl logs deploy/cloud-paste-api -n production --tail=100`,
  },
  {
    id: 'hcl',
    label: 'Terraform (HCL)',
    language: 'hcl',
    expiration: '7 days',
    code: `resource "aws_db_instance" "cloud_paste" {
  identifier        = "cloud-paste-prod"
  engine            = "postgres"
  engine_version    = "16.3"
  instance_class    = "db.t4g.micro"
  allocated_storage = 20
  publicly_accessible = false
}`,
  },
]

const FEATURES = [
  {
    icon: Link2,
    title: 'Instant Shareable URLs',
    description:
      'Generate an unguessable UUID link in milliseconds. Anyone with the link can view without creating an account.',
  },
  {
    icon: Clock,
    title: 'Server-Enforced Expiration',
    description:
      'Set lifetimes from 10 minutes to 7 days—or never. Expired pastes are blocked immediately and purged automatically.',
  },
  {
    icon: Code2,
    title: '14+ Languages Highlighted',
    description:
      'Clean syntax highlighting for JavaScript, Python, Go/C++, SQL, YAML, Bash, Dockerfile, Terraform, and plain notes.',
  },
  {
    icon: KeyRound,
    title: 'Optional Password Lock',
    description:
      'Protect sensitive configs or study notes with bcrypt-hashed passwords and verified unlock flows.',
  },
  {
    icon: Trash2,
    title: 'Token-Authorized Deletion',
    description:
      'Every paste issues a one-time deletion token so only the creator—never random viewers—can delete it early.',
  },
  {
    icon: ShieldCheck,
    title: 'XSS-Safe Read-Only Viewer',
    description:
      'Snippets render strictly as text tokens, never executed HTML or scripts, backed by Helmet and rate limiting.',
  },
]

const STEPS = [
  {
    step: '01',
    title: 'Paste & Configure',
    description: 'Drop in code, commands, or notes, pick a language, and choose an expiration window.',
  },
  {
    step: '02',
    title: 'Create & Copy Link',
    description: 'Cloud Paste stores your snippet securely and generates a unique shareable URL and deletion token.',
  },
  {
    step: '03',
    title: 'Share With Confidence',
    description: 'Recipients view formatted, syntax-highlighted content that expires automatically on schedule.',
  },
]

export default function LandingPage() {
  const [activePreviewId, setActivePreviewId] = useState(PREVIEW_SAMPLES[0].id)
  const activeSample =
    PREVIEW_SAMPLES.find((sample) => sample.id === activePreviewId) || PREVIEW_SAMPLES[0]

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      {/* Hero section */}
      <section className="grid items-center gap-10 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            Zero-friction cloud code &amp; note sharing
          </div>

          <h1 className="text-4xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            Share code. Share ideas. Instantly.
          </h1>

          <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
            Cloud Paste is a fast, secure workspace for sharing programming snippets, terminal
            commands, configuration files, and study notes with configurable auto-expiration and
            no account required.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/new"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-500/25 transition-colors hover:bg-indigo-500"
            >
              Create New Paste
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              How it works
            </a>
          </div>
        </div>

        {/* Live editor preview card */}
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/30">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900/90">
              <div className="flex items-center gap-1.5">
                {PREVIEW_SAMPLES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => setActivePreviewId(sample.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      sample.id === activeSample.id
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
              <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <Clock className="h-3 w-3" />
                {activeSample.expiration}
              </span>
            </div>

            <div className="p-3">
              <CodeViewer code={activeSample.code} language={activeSample.language} />
            </div>
          </div>
        </div>
      </section>

      {/* Feature highlights */}
      <section className="mt-20">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Built like a modern developer tool
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 sm:text-base">
            Designed with strict backend validation, server-side expiration checks, and clean
            read-only presentation.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon
            return (
              <div
                key={feature.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-slate-700"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {feature.description}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="mt-20">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/70 sm:p-10">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            How Cloud Paste works
          </h2>
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            {STEPS.map((item) => (
              <div key={item.step} className="relative">
                <span className="font-mono text-xs font-semibold tracking-wider text-indigo-600 dark:text-indigo-400">
                  STEP {item.step}
                </span>
                <h3 className="mt-2 text-lg font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
