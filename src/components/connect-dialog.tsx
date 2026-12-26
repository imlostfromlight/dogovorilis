import type { ReactNode, Ref } from "react";
import { Button } from "./button";
import { CodeBlock } from "./code-block";
import { DIALOG } from "./dialog-styles";

/** Окно, а не отдельная страница: текст встречи и итоги остаются на месте. */
export function ConnectDialog({ ref }: { ref: Ref<HTMLDialogElement> }) {
  return (
    <dialog
      ref={ref}
      aria-labelledby="connect-title"
      className={`${DIALOG} w-[min(48rem,calc(100vw-2rem))]`}
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id="connect-title" className="text-2xl font-semibold tracking-tight">
          Подключить к ИИ
        </h2>
        <form method="dialog">
          <Button type="submit">Закрыть</Button>
        </form>
      </div>
      <p className="mt-3 text-[17px] leading-relaxed">
        Добавьте этот адрес в своё ИИ-приложение, и оно сможет делать итоги встреч прямо в
        разговоре. Входить в аккаунт не нужно.
      </p>
      <CodeBlock code="{origin}/mcp" />
      <p className="mt-3 text-ink-soft">
        Claude и ChatGPT подключаются из интернета, поэтому адрес localhost им не подойдёт. Текст
        встречи обрабатывает DeepSeek с ключом сервера: «Свой ключ» действует только на этой
        странице. Можно отправить 5 запросов в минуту.
      </p>

      <Section title="Claude">
        <Steps>
          <li>
            Откройте <ExternalLink href="https://claude.ai/customize/connectors">Connectors</ExternalLink>{" "}
            и нажмите Add → Add custom connector.
          </li>
          <li>Вставьте адрес выше и выберите вход No sign-in.</li>
          <li>В новом чате напишите: «Сделай итоги этой встречи» и вставьте текст.</li>
        </Steps>
        <p className="mt-4">Для Claude Code достаточно одной команды:</p>
        <CodeBlock code="claude mcp add --transport http dogovorilis {origin}/mcp" />
      </Section>

      <Section title="ChatGPT">
        <Steps>
          <li>
            Включите Developer mode в{" "}
            <ExternalLink href="https://chatgpt.com/settings/security">настройках</ExternalLink>.
            На некоторых тарифах его может не быть.
          </li>
          <li>
            Откройте <ExternalLink href="https://chatgpt.com/plugins">Plugins</ExternalLink>,
            нажмите плюс и выберите добавление своего MCP-сервера.
          </li>
          <li>Вставьте адрес выше, выберите No authentication, создайте и установите плагин.</li>
        </Steps>
      </Section>

      <Section title="Codex">
        <p className="mt-3">Выполните в терминале:</p>
        <CodeBlock code="codex mcp add dogovorilis --url {origin}/mcp" />
      </Section>

      <Section title="DeepSeek">
        <p className="mt-3">
          Чат DeepSeek на сайте и в телефоне не умеет подключать внешние инструменты. Это умеет
          DeepSeek Harness, программа для разработчиков. Добавьте в её настройки:
        </p>
        <CodeBlock
          code={`- id: dogovorilis
  name: '@deepseek-ai/dsh-mcp-client'
  config:
    serverName: dogovorilis
    transport: streamable-http
    url: {origin}/mcp`}
        />
      </Section>

      <Section title="Notion">
        <p className="mt-3">
          Получите итоги встречи, нажмите «Экспорт», затем «Отправить в Notion». Понадобятся
          ссылка на страницу и ваш ключ Notion.
        </p>
      </Section>

      <Section title="API для своих программ">
        <p className="mt-3">
          Отправьте текст встречи методом POST. В ответе будут summary и tasks, у каждой задачи
          title, assignee, deadline и quote. Значение null значит, что на встрече этого не
          назвали.
        </p>
        <p className="mt-4">Windows PowerShell:</p>
        <CodeBlock
          code={`Invoke-RestMethod {origin}/api/v1/summaries -Method Post -ContentType "application/json; charset=utf-8" -Body '{"text": "Аня подготовит макет, Борис проверит форму."}' | ConvertTo-Json -Depth 5`}
        />
        <p className="mt-4">macOS и Linux:</p>
        <CodeBlock
          code={`curl {origin}/api/v1/summaries \\
  -H "Content-Type: application/json" \\
  -d '{"text": "Аня подготовит макет, Борис проверит форму."}'`}
        />
        <p className="mt-3">
          При ошибке придёт объект error с полями code и message. Код 429 значит, что нужно
          подождать минуту. Чтобы запрос шёл за счёт вашего баланса DeepSeek, добавьте в тело поле
          apiKey.
        </p>
      </Section>
    </dialog>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8 border-t border-rule pt-5 leading-relaxed">
      <h3 className="text-xl font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function Steps({ children }: { children: ReactNode }) {
  return <ol className="mt-3 list-decimal space-y-2 pl-5">{children}</ol>;
}

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="font-medium underline underline-offset-4"
    >
      {children}
    </a>
  );
}
