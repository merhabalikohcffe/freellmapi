import { useRecentAgents } from './useRecentAgents'
import { DesktopAgentsPage, desktopAgentBridge } from './DesktopAgentsPage'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { CheckCircle2, ExternalLink, Globe } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { useI18n } from '@/i18n'
import { PageHeader } from '@/components/page-header'
import { CopyButton } from '@/components/copy-button'
import { AgentIcon } from '@/components/agent-icons'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import toolCatalog from '@/data/agent-tools.json'

interface KeyResponse {
  apiKey: string
}

interface McpResponse {
  enabled: boolean
}

// Agents whose built-in web search tool the gateway serves from the search
// keys (#1174): Claude Code's WebSearch and Codex's web_search.
const WEB_SEARCH_TOOL_KEYS: Record<string, string> = {
  claude: 'search.agentsBadgeClaude',
  codex: 'search.agentsBadgeCodex',
}

function masked(value: string): string {
  if (value.length < 12) return '••••••••'
  return `${value.slice(0, 8)}${'•'.repeat(12)}${value.slice(-4)}`
}

export default function AgentsPage() {
  const bridge = desktopAgentBridge()
  return bridge ? <DesktopAgentsPage bridge={bridge} /> : <WebAgentsPage />
}

function WebAgentsPage() {
  const { t } = useI18n()
  const [revealKey, setRevealKey] = useState(false)
  const { data: keyData } = useQuery<KeyResponse>({
    queryKey: ['api-key'],
    queryFn: () => apiFetch('/api/settings/api-key'),
  })
  const { data: mcpData } = useQuery<McpResponse>({
    queryKey: ['enable-mcp'],
    queryFn: () => apiFetch('/api/settings/enable-mcp'),
  })
  const seen = useRecentAgents()
  const origin = import.meta.env.DEV
    ? `http://${window.location.hostname}:${__SERVER_PORT__}`
    : window.location.origin
  const shownKey = keyData?.apiKey
    ? (revealKey ? keyData.apiKey : masked(keyData.apiKey))
    : '…'
  const mcpUrl = `${origin}/mcp`

  return (
    <div>
      <PageHeader
        title={t('agents.title')}
        description={t('agents.description')}
        actions={
          <Button variant="outline" size="sm" onClick={() => setRevealKey(value => !value)}>
            {revealKey ? t('common.hide') : t('common.show')} {t('agents.apiKey')}
          </Button>
        }
      />

      <section aria-labelledby="browser-connect-title" className="mb-6 rounded-3xl border bg-card p-5">
        <h2 id="browser-connect-title" className="text-sm font-medium">{t('agents.browserConnect.title')}</h2>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t('agents.browserConnect.description')}</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="min-w-0 rounded-xl bg-muted/40 p-3">
            <p className="mb-1 text-xs font-medium">{t('agents.browserConnect.baseUrl')}</p>
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 break-all font-mono text-[11px]">{`${origin}/v1`}</code>
              <CopyButton text={`${origin}/v1`} className="size-7 shrink-0" label={t('common.copy')} />
            </div>
          </div>
          <div className="min-w-0 rounded-xl bg-muted/40 p-3">
            <p className="mb-1 text-xs font-medium">{t('agents.browserConnect.apiKey')}</p>
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 break-all font-mono text-[11px]">{shownKey}</code>
              <CopyButton
                text={keyData?.apiKey ?? '<unified-key>'}
                className="size-7 shrink-0"
                label={t('common.copy')}
              />
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{t('agents.browserConnect.manualOnly')}</p>
      </section>

      <section aria-labelledby="claude-ai-mcp-title" className="mb-6 rounded-3xl border bg-card p-5">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="claude-ai-mcp-title" className="text-sm font-medium">
              {t('agents.claudeAi.title')}
            </h2>
            <p className="mt-1 max-w-prose text-xs text-muted-foreground">
              {t('agents.claudeAi.description')}
            </p>
          </div>
          <Badge variant="outline" className={mcpData?.enabled
            ? 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
            : 'border-amber-500/30 text-amber-700 dark:text-amber-300'}>
            {mcpData?.enabled ? t('agents.claudeAi.mcpOn') : t('agents.claudeAi.mcpOff')}
          </Badge>
        </div>
        <ol className="mb-4 list-decimal space-y-1 ps-5 text-xs text-muted-foreground">
          <li>{t('agents.claudeAi.enableMcp')}</li>
          <li>{t('agents.claudeAi.configureConnector')}</li>
        </ol>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="min-w-0 rounded-xl bg-muted/40 p-3">
            <p className="mb-1 text-xs font-medium">{t('agents.claudeAi.mcpUrl')}</p>
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 break-all font-mono text-[11px]">{mcpUrl}</code>
              <CopyButton text={mcpUrl} className="size-7 shrink-0" label={t('agents.claudeAi.copyUrl')} />
            </div>
          </div>
          <div className="min-w-0 rounded-xl bg-muted/40 p-3">
            <p className="mb-1 text-xs font-medium">{t('agents.claudeAi.unifiedKey')}</p>
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 break-all font-mono text-[11px]">{shownKey}</code>
              <CopyButton
                text={keyData?.apiKey ?? '<unified-key>'}
                className="size-7 shrink-0"
                label={t('agents.claudeAi.copyKey')}
              />
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{t('agents.claudeAi.usage')}</p>
        <Link to="/keys" className="mt-3 inline-flex text-xs font-medium text-primary underline-offset-4 hover:underline">
          {t('agents.claudeAi.keysLink')}
        </Link>
      </section>

      <section aria-labelledby="chatgpt-mcp-title" className="mb-6 rounded-3xl border bg-card p-5">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="chatgpt-mcp-title" className="text-sm font-medium">
              {t('agents.chatgptMcp.title')}
            </h2>
            <p className="mt-1 max-w-prose text-xs text-muted-foreground">
              {t('agents.chatgptMcp.description')}
            </p>
          </div>
          <Badge variant="outline" className={mcpData?.enabled
            ? 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
            : 'border-amber-500/30 text-amber-700 dark:text-amber-300'}>
            {mcpData?.enabled ? t('agents.claudeAi.mcpOn') : t('agents.claudeAi.mcpOff')}
          </Badge>
        </div>
        <ol className="mb-4 list-decimal space-y-1 ps-5 text-xs text-muted-foreground">
          <li>{t('agents.chatgptMcp.enableMcp')}</li>
          <li>{t('agents.chatgptMcp.addWebServer')}</li>
          <li>{t('agents.chatgptMcp.authKeyHint')}</li>
        </ol>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="min-w-0 rounded-xl bg-muted/40 p-3">
            <p className="mb-1 text-xs font-medium">{t('agents.claudeAi.mcpUrl')}</p>
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 break-all font-mono text-[11px]">{mcpUrl}</code>
              <CopyButton text={mcpUrl} className="size-7 shrink-0" label={t('agents.claudeAi.copyUrl')} />
            </div>
          </div>
          <div className="min-w-0 rounded-xl bg-muted/40 p-3">
            <p className="mb-1 text-xs font-medium">{t('agents.chatgptMcp.authValue')}</p>
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 break-all font-mono text-[11px]">
                Bearer {shownKey}
              </code>
              <CopyButton
                text={`Bearer ${keyData?.apiKey ?? '<unified-key>'}`}
                className="size-7 shrink-0"
                label={t('agents.chatgptMcp.copyAuth')}
              />
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{t('agents.chatgptMcp.directLimit')}</p>
        <a
          href="https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt"
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline"
        >
          {t('agents.chatgptMcp.webGuide')} <ExternalLink className="size-3" />
        </a>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {toolCatalog.map(tool => {
          const traffic = seen(tool.id)
          const endpoint = tool.baseUrlSupport === 'root' ? origin : `${origin}/v1`
          // What the tool actually is, in one plain sentence. `t` echoes the
          // key back when neither the active locale nor English defines it, so
          // a catalog entry added ahead of its copy falls back to the wire
          // details rather than printing a dotted key at the reader.
          const descriptionKey = `agents.descriptions.${tool.id}`
          const description = t(descriptionKey)
          return (
            <Card key={tool.id} size="sm">
              <CardHeader>
                <AgentIcon id={tool.id} name={tool.name} className="mb-1.5" />
                <CardTitle>{tool.name}</CardTitle>
                <CardDescription className="text-xs">
                  {description === descriptionKey
                    ? `${tool.protocol} · ${tool.baseUrlSupport}`
                    : description}
                </CardDescription>
                <CardAction>
                  {traffic && (
                    <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 />
                      {t('agents.seenRecently')}
                    </Badge>
                  )}
                </CardAction>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-4">
                {WEB_SEARCH_TOOL_KEYS[tool.id] && (
                  <Badge
                    variant="outline"
                    className="h-auto w-fit whitespace-normal border-sky-600/30 py-0.5 text-[11px] text-sky-700 dark:text-sky-300"
                  >
                    <Globe />
                    {t(WEB_SEARCH_TOOL_KEYS[tool.id])}
                  </Badge>
                )}
                <div>
                  <p className="text-xs font-medium">{t('agents.manualLabel')}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{t('agents.manualHint')}</p>
                  <div className="mt-2 space-y-2">
                    <div className="min-w-0 rounded-xl border px-3 py-2">
                      <p className="mb-1 text-[11px] text-muted-foreground">{t('agents.endpoint')}</p>
                      <div className="flex items-center gap-2">
                        <code className="min-w-0 flex-1 break-all font-mono text-[11px]">{endpoint}</code>
                        <CopyButton text={endpoint} className="size-7 shrink-0" label={t('common.copy')} />
                      </div>
                    </div>
                    <div className="min-w-0 rounded-xl border px-3 py-2">
                      <p className="mb-1 text-[11px] text-muted-foreground">{t('agents.browserConnect.apiKey')}</p>
                      <div className="flex items-center gap-2">
                        <code className="min-w-0 flex-1 break-all font-mono text-[11px]">{shownKey}</code>
                        <CopyButton
                          text={keyData?.apiKey ?? '<unified-key>'}
                          className="size-7 shrink-0"
                          label={t('common.copy')}
                        />
                      </div>
                    </div>
                  </div>
                </div>
                <a
                  href={tool.docsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-auto inline-flex w-fit items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                >
                  {t('agents.documentation')} <ExternalLink className="size-3" />
                </a>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
