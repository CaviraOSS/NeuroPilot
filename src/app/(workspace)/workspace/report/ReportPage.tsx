'use client';

import SourcePicker from '../../_components/SourcePicker';
import { useSourceScope } from '../../_components/useSourceScope';
import type { report_document, report_input_type, report_summary } from '../../../../modules/study/report';
import { Icon } from '../../_components/Icon';
import ToolPage from '../../_components/ToolPage';
import { createStudioArtifacts, exportStudioText, SavedArtifacts, studioDate, useTopicPrefill, type StudioWorkspace } from './studio-artifacts';
import { AiButton } from '@/components/pagelm/ai-button';
import { Field, Notice, Panel, Split } from '@/components/pagelm/page-kit';

const kinds = {
  briefing: 'Briefing',
  'study-guide': 'Study guide',
  faq: 'FAQ',
  timeline: 'Timeline',
} satisfies Record<report_input_type['kind'], string>;

type Kind = keyof typeof kinds;
const kindLabel = (kind: string) => Object.hasOwn(kinds, kind) ? kinds[kind as Kind] : 'Report';

const useReports = createStudioArtifacts<report_document, Kind, report_summary>({
  path: '/report',
  field: 'report',
  choiceField: 'kind',
  label: 'report',
  busyLabel: 'Report',
  defaultChoice: 'briefing',
  read(value) {
    const report = value as report_document | undefined;
    return report && typeof report.title === 'string' && Array.isArray(report.sections) ? report : null;
  },
});

function reportMarkdown(report: report_document, topic: string, kind: string) {
  const lines = [`# ${report.title}`, ''];
  if (report.subtitle) lines.push(`_${report.subtitle}_`, '');
  lines.push(`**${kindLabel(kind)}** · ${topic}`, '');
  report.sections.forEach((section, index) => {
    lines.push(`## ${index + 1}. ${section.heading}`, '', section.summary, '');
    lines.push(...section.bullets.map(bullet => `- ${bullet}`), '');
  });
  if (report.keyTerms?.length) lines.push('## Key terms', '', ...report.keyTerms.map(term => `- **${term.term}** — ${term.definition}`), '');
  if (report.questions?.length) {
    lines.push('## Check your understanding', '');
    report.questions.forEach(item => lines.push(`**${item.question}**`, '', item.answer, ''));
  }
  return lines.join('\n');
}

function ReportSheet({ report, topic, kind }: { report: report_document; topic: string; kind: string }) {
  return (
    <article className="report-sheet" id="reportSheet">
      <header className="report-head">
        <span className="report-kind">{kindLabel(kind)} · {topic}</span>
        <h2>{report.title}</h2>
        {report.subtitle && <p className="report-subtitle">{report.subtitle}</p>}
      </header>
      <div className="report-body">
        {report.sections.map((section, index) => (
          <section className="report-section" key={index}>
            <h3><span className="report-num">{String(index + 1).padStart(2, '0')}</span>{section.heading}</h3>
            <p>{section.summary}</p>
            <ul>{section.bullets.map((bullet, index) => <li key={index}>{bullet}</li>)}</ul>
          </section>
        ))}
      </div>
      {!!report.keyTerms?.length && (
        <section className="report-terms">
          <h3>Key terms</h3>
          <dl>{report.keyTerms.map(({ term, definition }, index) => <div key={index}><dt>{term}</dt><dd>{definition}</dd></div>)}</dl>
        </section>
      )}
      {!!report.questions?.length && (
        <section className="report-questions">
          <h3>Check your understanding</h3>
          {report.questions.map(({ question, answer }, index) => <details key={index}><summary>{question}</summary><p>{answer}</p></details>)}
        </section>
      )}
    </article>
  );
}

export default function ReportPage(workspace: StudioWorkspace) {
  const { ready, navigate } = workspace;
  const { scope, picker } = useSourceScope();
  const state = useReports(workspace);
  useTopicPrefill(state.setTopic);
  const { choice, current, error, operation, topic } = state;
  const busy = operation?.type === 'generate';
  const actions = current && (
    <div className="studio-actions react-study-actions">
      <button className="action secondary" type="button" onClick={() => exportStudioText(current.topic || current.content.title, 'report.md', reportMarkdown(current.content, current.topic, current.choice))}>
        <Icon name="download" size={17} /> Export Markdown
      </button>
      <button className="action secondary" type="button" onClick={() => window.print()}><Icon name="file" size={17} /> Print</button>
    </div>
  );

  return (
    <ToolPage back={() => navigate('practice')} title="Report" description="Turn a topic into a structured briefing, study guide, FAQ or timeline" actions={actions}>
      <Split className="pl-split--workbench report-studio react-study-tool">
        <Panel title="Report brief">
          <SourcePicker compact {...picker} disabled={!!operation} />
          <form id="studioReportForm" className="pl-workbench-stack" onSubmit={event => { event.preventDefault(); void state.generate(scope); }}>
            <Field label="Topic"><input name="topic" maxLength={4000} value={topic} placeholder="e.g. Chemical bonding" required disabled={!ready || !!operation} onChange={event => state.setTopic(event.target.value)} /></Field>
            <Field label="Format"><select name="kind" value={choice} disabled={!ready || !!operation} onChange={event => state.setChoice(event.target.value as Kind)}>
              {Object.entries(kinds).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select></Field>
            <div><AiButton variant="solid" cancellable={false} loadingLabel="Writing report" doneLabel="Report ready" disabled={!ready || !!operation || !topic.trim()} onClick={() => state.generate(scope)}>Generate report</AiButton></div>
            <small className="pl-hint">Reports use your learning profile when personalisation is enabled.</small>
          </form>
          {busy && <p className="pl-hint" role="status">Writing your report…</p>}
          {error && <Notice tone="error">{error}</Notice>}
        </Panel>
        {current ? <ReportSheet key={current.id} report={current.content} topic={current.topic} kind={current.choice} /> : (
          <Panel title="Report preview"><p className="pl-hint">The report will appear here. Once it’s ready, you can print it or export Markdown.</p></Panel>
        )}
      </Split>
      <div className="react-study-tool">
        <SavedArtifacts heading="Saved reports" label="Reports" rows={state.rows} loading={state.loading} error={state.listError}
          active={current?.id} operation={operation} describe={row => `${kindLabel(row.kind)} · ${row.topic} · ${studioDate(row.created)}`}
          open={state.open} remove={state.remove} refresh={state.refresh} />
      </div>
    </ToolPage>
  );
}
