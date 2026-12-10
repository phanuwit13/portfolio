import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { education, experiences, profile, selectedWork, skillGroups } from '../data/profile';
import './question-guide.css';

interface Message {
  id: number;
  role: 'guide' | 'visitor';
  text: string;
  contact?: boolean;
}

const introduction: Message = {
  id: 0,
  role: 'guide',
  text: `Ask about ${profile.firstName}’s experience, skills, education, or how to get in touch. Every answer comes from his résumé.`,
};

function answerQuestion(question: string): Omit<Message, 'id' | 'role'> {
  const text = question.toLowerCase().trim();
  const has = (pattern: RegExp) => pattern.test(text);

  if (has(/contact|email|phone|reach|linkedin|ติดต่อ|อีเมล|เบอร์/)) {
    return {
      text: `You can reach ${profile.firstName} at ${profile.email} or ${profile.phone}. His LinkedIn profile is linked below.`,
      contact: true,
    };
  }

  if (has(/available|availability|freelance|salary|rate|hire|hiring|remote|relocat|ว่าง|เงินเดือน|รับงาน/)) {
    return {
      text: `The résumé does not specify availability, rates, or work preferences. Please contact ${profile.firstName} directly to discuss an opportunity.`,
      contact: true,
    };
  }

  const company = experiences.find((experience) => {
    const aliases: Record<string, RegExp> = {
      '7solutions': /7\s?solutions|seven solutions/,
      'WeStride': /westride|we stride/,
      'Big C': /big\s?c/,
      'HarmonyX': /harmony/,
      'Chomchob': /chomchob/,
    };
    return aliases[experience.shortName]?.test(text);
  });

  if (company) {
    return {
      text: `${company.role} at ${company.company}\n${company.period}${company.earlierRole ? `\nBefore that: ${company.earlierRole.role}, ${company.earlierRole.period}` : ''}\n\n${[company.context, ...company.highlights].filter(Boolean).join(' ')}`,
    };
  }

  if (has(/educat|university|degree|study|studied|graduat|gpa|award|honor|เรียน|การศึกษา/)) {
    return {
      text: `${education.degree}, ${education.institution} (${education.period}). GPA ${education.gpa}, ${education.distinction}.\n\n${education.award} — ${education.awardDescription}.`,
    };
  }

  if (has(/manag|leader|people|team|idp|career path|performance|apprais|ผู้จัดการ|หัวหน้า|ทีม/)) {
    const current = experiences[0];
    return {
      text: `${profile.firstName} has been ${current.role} at ${current.shortName} since ${current.period.split(' — ')[0]}. He serves as technical advisor, oversees project execution and resources, mentors engineers through tailored IDPs and career paths, and conducts performance and salary appraisals.${current.earlierRole ? `\n\nBefore that he was ${current.earlierRole.role} there (${current.earlierRole.period}).` : ''}`,
    };
  }

  if (has(/teach|mentor|instruct|coach|สอน/)) {
    const instructor = experiences.find((experience) => experience.shortName === 'WeStride')!;
    return {
      text: `${profile.firstName} is a ${instructor.role} at ${instructor.company} (${instructor.period}). ${instructor.highlights.join(' ')}`,
    };
  }

  if (has(/skill|stack|technolog|framework|react|next|typescript|javascript|backend|frontend|database|ทักษะ|เทคโนโลยี/)) {
    return {
      text: `His résumé lists:\n\n${skillGroups.map((group) => `${group.category}: ${group.skills.join(', ')}`).join('\n\n')}`,
    };
  }

  if (has(/project|portfolio|built|build|product|commerce|crm|ผลงาน|โปรเจกต์/)) {
    return {
      text: `His professional work includes:\n\n${selectedWork.map((work) => `${work.title} at ${work.company}: ${work.description}`).join('\n\n')}\n\nThese are areas of professional work described in the résumé.`,
    };
  }

  if (has(/test|quality|jest|architecture|lead|reliab|สถาปัตยกรรม/)) {
    return {
      text: `At 7solutions, as Senior Front-End Web Developer, ${profile.firstName} led scalable front-end architecture from scratch with React, TypeScript, and Next.js, backed by Jest unit testing. At Big C, he led code reviews, managed technical debt, and mentored junior developers.`,
    };
  }

  if (has(/experience|career|work|job|role|current|year|ประสบการณ์|ทำงาน/)) {
    return {
      text: `${profile.firstName} has ${profile.experience} of experience, according to his résumé. His career includes:\n\n${experiences.map((experience) => `${experience.role} · ${experience.shortName}\n${experience.period}${experience.earlierRole ? `\n${experience.earlierRole.role} · ${experience.earlierRole.period}` : ''}`).join('\n\n')}`,
    };
  }

  if (has(/hello|^hi\b|^hey\b|about|who|introduc|summary|สวัสดี|แนะนำ/)) {
    return { text: `${profile.name} — ${profile.title}.\n\n${profile.summary}` };
  }

  if (has(/résumé|resume|download|cv/)) {
    return { text: 'You can download the original résumé using the “Download résumé” link below. You can also ask me about experience, skills, education, or contact details.' };
  }

  return {
    text: `I could not find an answer to that in the résumé. Try asking about experience, skills, projects, education, or contact ${profile.firstName} directly for more detail.`,
    contact: true,
  };
}

/** A speech bubble drawn like a neon tube. */
function Bubble({ large = false }: { large?: boolean }) {
  const size = large ? 34 : 22;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M6 7h20a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H15l-6 5v-5H6a3 3 0 0 1-3-3V10a3 3 0 0 1 3-3Z" fill="currentColor" opacity=".14" />
      <path d="M6 7h20a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H15l-6 5v-5H6a3 3 0 0 1-3-3V10a3 3 0 0 1 3-3Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M10 15h.01M16 15h.01M22 15h.01" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export default function QuestionGuide() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<Message[]>([introduction]);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const conversationRef = useRef<HTMLDivElement>(null);
  const messageId = useRef(1);
  const titleId = useId();
  const descriptionId = useId();
  const inputId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      dialog.showModal();
      inputRef.current?.focus({ preventScroll: true });
    } else if (dialog.open) {
      dialog.close();
      triggerRef.current?.focus({ preventScroll: true });
    }
  }, [open]);

  useEffect(() => {
    const conversation = conversationRef.current;
    if (open && conversation) conversation.scrollTop = conversation.scrollHeight;
  }, [messages, open]);

  const ask = (value: string) => {
    const submitted = value.trim();
    if (!submitted) return;
    const answer = answerQuestion(submitted);
    const visitorMessage: Message = { id: messageId.current++, role: 'visitor', text: submitted };
    const guideMessage: Message = { id: messageId.current++, role: 'guide', ...answer };
    setMessages((previous) => [
      ...previous,
      visitorMessage,
      guideMessage,
    ]);
    setQuestion('');
    inputRef.current?.focus({ preventScroll: true });
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    ask(question);
  };

  return (
    <>
      <button
        className="qa-trigger"
        ref={triggerRef}
        type="button"
        aria-label="Ask about Phanuwit’s résumé"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <span className="qa-trigger-icon"><Bubble /></span>
        <span className="qa-trigger-jp" lang="ja" aria-hidden="true">質問</span>
        <span>Ask</span>
      </button>

      <dialog
        ref={dialogRef}
        className="qa-dialog"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onCancel={(event) => {
          event.preventDefault();
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            const bounds = event.currentTarget.getBoundingClientRect();
            if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) {
              setOpen(false);
            }
          }
        }}
      >
        <div className="qa-panel">
          <header className="qa-header">
            <span className="qa-avatar"><Bubble large /></span>
            <div className="qa-heading">
              <h2 id={titleId}>Questions &amp; answers</h2>
              <p id={descriptionId}>Answers taken from the résumé</p>
            </div>
            <button className="qa-close" type="button" aria-label="Close résumé guide" onClick={() => setOpen(false)}>
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.2" /></svg>
            </button>
          </header>

          <div className="qa-conversation" ref={conversationRef} role="log" aria-label="Résumé questions and answers" aria-live="polite" aria-relevant="additions" tabIndex={0}>
            {messages.map((message) => (
              <article className={`qa-message qa-message--${message.role}`} key={message.id}>
                <span className="qa-message-label">{message.role === 'guide' ? 'Résumé' : 'You'}</span>
                <p>{message.text}</p>
                {message.contact && (
                  <div className="qa-contact-links">
                    <a href={`mailto:${profile.email}`}>Send an email ↗</a>
                    <a href={profile.linkedIn} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
                  </div>
                )}
              </article>
            ))}
          </div>

          <div className="qa-compose">
            <div className="qa-prompts" aria-label="Suggested questions">
              {['Experience', 'Skills', 'Contact'].map((prompt) => (
                <button key={prompt} type="button" onClick={() => ask(prompt)}>{prompt}<span aria-hidden="true">↗</span></button>
              ))}
            </div>
            <form className="qa-form" onSubmit={submit}>
              <label className="qa-sr-only" htmlFor={inputId}>Ask about Phanuwit’s résumé</label>
              <input id={inputId} ref={inputRef} value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={400} placeholder="What would you like to know?" autoComplete="off" />
              <button type="submit" disabled={!question.trim()} aria-label="Send question">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 15V5m-4 4 4-4 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            </form>
            <footer className="qa-footer"><span>Nothing is sent anywhere.</span><a href={profile.resume} download>Download résumé ↗</a></footer>
          </div>
        </div>
      </dialog>
    </>
  );
}
