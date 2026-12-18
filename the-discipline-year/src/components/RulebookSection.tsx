import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { RULES } from '../../shared/discipline.ts';

export const RulebookSection: React.FC = () => {
  return (
    <section id="rulebook" aria-labelledby="rulebook-heading">
      <div className="section-heading-row">
        <div>
          <h2 id="rulebook-heading" className="section-title">
            MY RULEBOOK
          </h2>
          <p className="section-subtitle">
            Non-negotiable personal standards for discipline, study, character, and Brahmacharya.
          </p>
        </div>
      </div>

      <div className="rules-grid">
        {RULES.map((rule) => (
          <article key={rule.id} className="rule-card">
            <div>
              <div className="rule-code">{rule.code}</div>
              <h3 className="rule-title">{rule.title}</h3>
            </div>

            <ul className="card-list">
              {rule.principles.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>

            {rule.consequences && rule.consequences.length > 0 && (
              <div className="rule-consequences">
                {rule.consequenceTitle && (
                  <div className="rule-consequences-title">{rule.consequenceTitle}</div>
                )}
                <ol style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {rule.consequences.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ol>
              </div>
            )}

            {rule.note && <p className="card-note">{rule.note}</p>}
          </article>
        ))}
      </div>

      <div className="important-notice" role="note">
        <ShieldAlert size={20} style={{ flexShrink: 0, marginTop: '2px', color: '#e4e4e7' }} />
        <div>
          <strong style={{ color: 'var(--text-primary)' }}>IMPORTANT:</strong> Illness, genuine
          emergencies and circumstances outside my control must not trigger punishment.
        </div>
      </div>
    </section>
  );
};
