import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Politica de Privacidade | Pulse Reader",
  description: "Politica de privacidade do Pulse Reader por Takashi Solucoes SAAS",
};

const sectionTitle =
  "text-2xl font-headline font-bold text-[#ff2d78] mt-10 mb-4";
const paragraph = "text-[#e8e0f0] font-body leading-relaxed mb-4";
const listItem = "text-[#e8e0f0] font-body leading-relaxed mb-2";
const secondary = "text-[#a098b0] font-label text-sm";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#0a0a12] px-4 py-12">
      <div className="max-w-3xl mx-auto">
        <Link
          href="/app/today"
          className="inline-block text-[#00ffcc] font-label text-sm mb-8 hover:underline"
        >
          &larr; Voltar
        </Link>

        <h1
          className="text-4xl md:text-5xl font-headline font-bold text-[#ff2d78] mb-2"
          style={{ textShadow: "0 0 20px rgba(255, 45, 120, 0.5)" }}
        >
          Politica de Privacidade
        </h1>

        <p className={secondary}>
          Ultima atualizacao: 23 de marco de 2026
        </p>

        <p className={`${paragraph} mt-8`}>
          Bem-vindo ao <strong className="text-[#ff2d78]">Pulse Reader</strong>,
          operado por <strong>Takashi Solucoes SAAS</strong>. Nos levamos a
          protecao dos seus dados a serio &mdash; tao a serio quanto a
          integridade de um feed RSS bem formatado. Esta politica descreve como
          coletamos, usamos e protegemos suas informacoes ao utilizar nossa
          plataforma.
        </p>

        {/* Coleta de Dados */}
        <h2
          className={sectionTitle}
          style={{ textShadow: "0 0 12px rgba(255, 45, 120, 0.4)" }}
        >
          01 // Coleta de Dados
        </h2>
        <p className={paragraph}>
          Quando voce cria uma conta no Pulse Reader, coletamos os seguintes
          dados:
        </p>
        <ul className="list-disc list-inside ml-4 mb-4">
          <li className={listItem}>
            <strong>E-mail</strong> &mdash; utilizado como identificador unico
            da sua conta e para comunicacoes essenciais do servico.
          </li>
          <li className={listItem}>
            <strong>Nome</strong> &mdash; para personalizacao da interface e
            comunicacoes.
          </li>
          <li className={listItem}>
            <strong>Dados do Google OAuth</strong> &mdash; ao autenticar via
            Google, recebemos seu nome, e-mail e foto de perfil conforme
            autorizado por voce. Nao acessamos contatos, arquivos ou qualquer
            outro dado da sua conta Google.
          </li>
        </ul>

        {/* Uso dos Dados */}
        <h2
          className={sectionTitle}
          style={{ textShadow: "0 0 12px rgba(255, 45, 120, 0.4)" }}
        >
          02 // Uso dos Dados
        </h2>
        <p className={paragraph}>Seus dados sao utilizados exclusivamente para:</p>
        <ul className="list-disc list-inside ml-4 mb-4">
          <li className={listItem}>
            Autenticacao e gerenciamento da sua conta.
          </li>
          <li className={listItem}>
            Personalizacao dos seus feeds RSS &mdash; organizacao de pastas,
            artigos salvos e preferencias de leitura.
          </li>
          <li className={listItem}>
            Armazenamento das suas preferencias de interface (tema, idioma,
            layout).
          </li>
          <li className={listItem}>
            Processamento de pagamentos e gerenciamento de assinatura.
          </li>
          <li className={listItem}>
            Comunicacoes operacionais do servico (nunca spam, nunca marketing
            nao-solicitado).
          </li>
        </ul>

        {/* Armazenamento */}
        <h2
          className={sectionTitle}
          style={{ textShadow: "0 0 12px rgba(255, 45, 120, 0.4)" }}
        >
          03 // Armazenamento de Dados
        </h2>
        <p className={paragraph}>
          Todos os seus dados sao armazenados em uma instancia{" "}
          <strong>Supabase self-hosted</strong> em infraestrutura localizada no{" "}
          <strong>Brasil</strong>. Isso significa que seus dados nao saem do
          territorio nacional, em conformidade com a LGPD (Lei Geral de Protecao
          de Dados).
        </p>
        <p className={paragraph}>
          Utilizamos criptografia em transito (TLS/HTTPS) e controles de acesso
          rigorosos no banco de dados com Row Level Security (RLS) para garantir
          que apenas voce tenha acesso aos seus dados.
        </p>

        {/* Cookies e localStorage */}
        <h2
          className={sectionTitle}
          style={{ textShadow: "0 0 12px rgba(255, 45, 120, 0.4)" }}
        >
          04 // Cookies e Armazenamento Local
        </h2>
        <p className={paragraph}>
          O Pulse Reader utiliza cookies e localStorage para:
        </p>
        <ul className="list-disc list-inside ml-4 mb-4">
          <li className={listItem}>
            <strong>Sessao de autenticacao</strong> &mdash; cookie seguro para
            manter voce logado.
          </li>
          <li className={listItem}>
            <strong>Preferencia de tema</strong> &mdash; armazenado em
            localStorage para aplicar seu tema preferido (dark/light)
            instantaneamente.
          </li>
          <li className={listItem}>
            <strong>Preferencia de idioma</strong> &mdash; armazenado em
            localStorage.
          </li>
        </ul>
        <p className={paragraph}>
          Nao utilizamos cookies de rastreamento, analytics de terceiros ou
          pixels de monitoramento. Sua navegacao e sua.
        </p>

        {/* Compartilhamento com Terceiros */}
        <h2
          className={sectionTitle}
          style={{ textShadow: "0 0 12px rgba(255, 45, 120, 0.4)" }}
        >
          05 // Compartilhamento com Terceiros
        </h2>
        <p className={paragraph}>
          Nao vendemos, alugamos ou compartilhamos seus dados pessoais com
          terceiros para fins de marketing. O unico servico externo com o qual
          compartilhamos dados e:
        </p>
        <ul className="list-disc list-inside ml-4 mb-4">
          <li className={listItem}>
            <strong>Stripe</strong> &mdash; nosso processador de pagamentos.
            Quando voce assina o Pulse Reader, seu e-mail e dados de pagamento
            sao processados diretamente pelo Stripe, que possui certificacao PCI
            DSS Level 1. Nos nao armazenamos dados de cartao de credito em
            nossos servidores.
          </li>
        </ul>
        <p className={paragraph}>
          Para mais informacoes sobre como o Stripe trata seus dados, consulte a{" "}
          <a
            href="https://stripe.com/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#00ffcc] hover:underline"
          >
            politica de privacidade do Stripe
          </a>
          .
        </p>

        {/* Direitos do Usuario */}
        <h2
          className={sectionTitle}
          style={{ textShadow: "0 0 12px rgba(255, 45, 120, 0.4)" }}
        >
          06 // Seus Direitos
        </h2>
        <p className={paragraph}>
          Em conformidade com a LGPD, voce tem os seguintes direitos sobre seus
          dados pessoais:
        </p>
        <ul className="list-disc list-inside ml-4 mb-4">
          <li className={listItem}>
            <strong>Acesso</strong> &mdash; solicitar uma copia de todos os
            dados que temos sobre voce.
          </li>
          <li className={listItem}>
            <strong>Correcao</strong> &mdash; atualizar ou corrigir dados
            imprecisos.
          </li>
          <li className={listItem}>
            <strong>Exclusao</strong> &mdash; solicitar a remocao completa da
            sua conta e todos os dados associados. A exclusao e irreversivel e
            sera processada em ate 5 dias uteis.
          </li>
          <li className={listItem}>
            <strong>Portabilidade</strong> &mdash; exportar seus dados em
            formato estruturado.
          </li>
          <li className={listItem}>
            <strong>Revogacao de consentimento</strong> &mdash; revogar
            autorizacoes concedidas a qualquer momento.
          </li>
        </ul>

        {/* Contato */}
        <h2
          className={sectionTitle}
          style={{ textShadow: "0 0 12px rgba(255, 45, 120, 0.4)" }}
        >
          07 // Contato
        </h2>
        <p className={paragraph}>
          Para exercer qualquer um dos seus direitos ou tirar duvidas sobre esta
          politica, entre em contato:
        </p>
        <ul className="list-none ml-0 mb-4">
          <li className={`${listItem} flex items-center gap-2`}>
            <span className="text-[#ff2d78] font-label">WhatsApp:</span>
            <a
              href="https://wa.me/5511995955869"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#00ffcc] hover:underline"
            >
              (11) 99595-5869
            </a>
          </li>
          <li className={`${listItem} flex items-center gap-2`}>
            <span className="text-[#ff2d78] font-label">E-mail:</span>
            <a
              href="mailto:suporte@taketakeia.com.br"
              className="text-[#00ffcc] hover:underline"
            >
              suporte@taketakeia.com.br
            </a>
          </li>
        </ul>

        {/* Footer */}
        <div className="border-t border-[#1a1a2e] mt-12 pt-8">
          <p className={secondary}>
            &copy; {new Date().getFullYear()} Takashi Solucoes SAAS. Todos os
            direitos reservados.
          </p>
          <p className={`${secondary} mt-1`}>
            Pulse Reader &mdash; Seu leitor de feeds, sem ruido.
          </p>
        </div>
      </div>
    </div>
  );
}
