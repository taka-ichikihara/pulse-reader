import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Termos de Uso | Pulse Reader",
  description: "Termos de uso do Pulse Reader - Takashi Soluções SAAS",
};

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#0a0a12] text-[#e8e0f0] font-body">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <Link
          href={`${BASE_PATH}/app/today`}
          className="inline-block mb-10 text-[#00ffcc] hover:underline font-label text-sm tracking-wide"
        >
          &larr; Voltar
        </Link>

        <h1
          className="text-4xl font-headline font-bold text-[#ff2d78] mb-2"
          style={{ textShadow: "0 0 20px rgba(255, 45, 120, 0.5)" }}
        >
          Termos de Uso
        </h1>
        <p className="text-[#a098b0] font-label text-sm mb-12">
          Ultima atualizacao: 23 de marco de 2026
        </p>

        <section className="mb-10">
          <h2
            className="text-2xl font-headline font-semibold text-[#ff2d78] mb-4"
            style={{ textShadow: "0 0 12px rgba(255, 45, 120, 0.4)" }}
          >
            1. Aceitacao dos Termos
          </h2>
          <p className="leading-relaxed">
            Ao acessar ou utilizar o Pulse Reader, voce concorda integralmente com estes Termos de
            Uso. Se nao concordar com qualquer disposicao aqui descrita, nao utilize a plataforma.
            O simples acesso ao servico configura aceitacao tacita e vinculante destes termos.
          </p>
        </section>

        <section className="mb-10">
          <h2
            className="text-2xl font-headline font-semibold text-[#ff2d78] mb-4"
            style={{ textShadow: "0 0 12px rgba(255, 45, 120, 0.4)" }}
          >
            2. Descricao do Servico
          </h2>
          <p className="leading-relaxed mb-4">
            O Pulse Reader e um leitor de feeds RSS com curadoria inteligente, desenvolvido e
            operado pela <strong>Takashi Solucoes SAAS</strong>. A plataforma permite que voce
            agregue, organize e consuma conteudo de diversas fontes da web em uma interface
            unificada e otimizada para leitura.
          </p>
          <p className="leading-relaxed">
            O servico inclui, entre outras funcionalidades: assinatura de feeds RSS, organizacao
            por pastas, modo de leitura sem distracoes, salvamento de artigos e curadoria
            personalizada de conteudo. Funcionalidades podem ser adicionadas, modificadas ou
            removidas a qualquer momento, a criterio exclusivo da Takashi Solucoes SAAS.
          </p>
        </section>

        <section className="mb-10">
          <h2
            className="text-2xl font-headline font-semibold text-[#ff2d78] mb-4"
            style={{ textShadow: "0 0 12px rgba(255, 45, 120, 0.4)" }}
          >
            3. Conta do Usuario
          </h2>
          <p className="leading-relaxed mb-4">
            Para utilizar o Pulse Reader, voce devera criar uma conta fornecendo informacoes
            verdadeiras e atualizadas. Voce e inteiramente responsavel por manter a
            confidencialidade de suas credenciais de acesso e por todas as atividades realizadas
            sob sua conta.
          </p>
          <p className="leading-relaxed">
            Em caso de uso nao autorizado ou qualquer violacao de seguranca, voce deve nos
            notificar imediatamente. A Takashi Solucoes SAAS nao se responsabiliza por perdas ou
            danos resultantes do uso nao autorizado de sua conta.
          </p>
        </section>

        <section className="mb-10">
          <h2
            className="text-2xl font-headline font-semibold text-[#ff2d78] mb-4"
            style={{ textShadow: "0 0 12px rgba(255, 45, 120, 0.4)" }}
          >
            4. Planos e Pagamentos
          </h2>
          <p className="leading-relaxed mb-4">
            O Pulse Reader oferece um periodo de trial gratuito para que voce possa avaliar a
            plataforma sem compromisso. Ao final do trial, sera necessario assinar um dos planos
            pagos para continuar utilizando o servico.
          </p>
          <p className="leading-relaxed mb-4">
            Os pagamentos sao processados de forma segura pela <strong>Stripe</strong>, plataforma
            global de pagamentos. Ao fornecer seus dados de pagamento, voce autoriza a cobranca
            recorrente conforme o plano selecionado (mensal ou anual).
          </p>
          <p className="leading-relaxed">
            Os precos podem ser alterados mediante aviso previo de 30 dias. Alteracoes de preco nao
            afetam o ciclo de cobranca vigente no momento da mudanca.
          </p>
        </section>

        <section className="mb-10">
          <h2
            className="text-2xl font-headline font-semibold text-[#ff2d78] mb-4"
            style={{ textShadow: "0 0 12px rgba(255, 45, 120, 0.4)" }}
          >
            5. Conteudo de Terceiros
          </h2>
          <p className="leading-relaxed mb-4">
            O Pulse Reader agrega conteudo de feeds RSS publicados por fontes externas. Todo o
            conteudo exibido atraves dos feeds e de responsabilidade exclusiva de seus respectivos
            autores e publicadores.
          </p>
          <p className="leading-relaxed">
            A Takashi Solucoes SAAS nao endossa, garante a precisao, nem se responsabiliza pelo
            conteudo de terceiros exibido na plataforma. A exibicao de qualquer conteudo nao
            implica afiliacao ou aprovacao por parte do Pulse Reader.
          </p>
        </section>

        <section className="mb-10">
          <h2
            className="text-2xl font-headline font-semibold text-[#ff2d78] mb-4"
            style={{ textShadow: "0 0 12px rgba(255, 45, 120, 0.4)" }}
          >
            6. Propriedade Intelectual
          </h2>
          <p className="leading-relaxed mb-4">
            Todo o codigo-fonte, design, logotipos, marcas, textos originais e demais elementos que
            compoe o Pulse Reader sao propriedade exclusiva da Takashi Solucoes SAAS, protegidos
            pelas leis brasileiras de propriedade intelectual e direitos autorais.
          </p>
          <p className="leading-relaxed">
            E expressamente proibida a reproducao, distribuicao, engenharia reversa,
            descompilacao ou qualquer forma de uso nao autorizado dos materiais proprietarios da
            plataforma.
          </p>
        </section>

        <section className="mb-10">
          <h2
            className="text-2xl font-headline font-semibold text-[#ff2d78] mb-4"
            style={{ textShadow: "0 0 12px rgba(255, 45, 120, 0.4)" }}
          >
            7. Limitacao de Responsabilidade
          </h2>
          <p className="leading-relaxed mb-4">
            O Pulse Reader e fornecido &quot;como esta&quot; e &quot;conforme disponivel&quot;, sem
            garantias de qualquer natureza, expressas ou implicitas. A Takashi Solucoes SAAS nao
            garante que o servico sera ininterrupto, livre de erros ou completamente seguro.
          </p>
          <p className="leading-relaxed">
            Em nenhuma hipotese a Takashi Solucoes SAAS sera responsavel por danos indiretos,
            incidentais, especiais, consequenciais ou punitivos, incluindo perda de dados, lucros
            cessantes ou interrupcao de negocios, decorrentes do uso ou da incapacidade de uso do
            servico.
          </p>
        </section>

        <section className="mb-10">
          <h2
            className="text-2xl font-headline font-semibold text-[#ff2d78] mb-4"
            style={{ textShadow: "0 0 12px rgba(255, 45, 120, 0.4)" }}
          >
            8. Cancelamento e Reembolso
          </h2>
          <p className="leading-relaxed mb-4">
            Voce pode cancelar sua assinatura a qualquer momento diretamente pelo painel da sua
            conta. O cancelamento sera efetivado ao final do ciclo de cobranca vigente, e voce
            mantera acesso ao servico ate essa data.
          </p>
          <p className="leading-relaxed">
            Reembolsos nao sao concedidos para periodos parciais de uso. Em casos excepcionais,
            solicitacoes de reembolso podem ser analisadas individualmente pela equipe de suporte,
            a criterio da Takashi Solucoes SAAS.
          </p>
        </section>

        <section className="mb-10">
          <h2
            className="text-2xl font-headline font-semibold text-[#ff2d78] mb-4"
            style={{ textShadow: "0 0 12px rgba(255, 45, 120, 0.4)" }}
          >
            9. Modificacoes nos Termos
          </h2>
          <p className="leading-relaxed">
            A Takashi Solucoes SAAS reserva-se o direito de modificar estes Termos de Uso a
            qualquer momento. Alteracoes significativas serao comunicadas por e-mail ou notificacao
            na plataforma com antecedencia minima de 15 dias. O uso continuado do servico apos a
            entrada em vigor das alteracoes constitui aceitacao dos novos termos.
          </p>
        </section>

        <section className="mb-10">
          <h2
            className="text-2xl font-headline font-semibold text-[#ff2d78] mb-4"
            style={{ textShadow: "0 0 12px rgba(255, 45, 120, 0.4)" }}
          >
            10. Contato
          </h2>
          <p className="leading-relaxed mb-4">
            Para duvidas, sugestoes ou solicitacoes relacionadas a estes Termos de Uso, entre em
            contato conosco:
          </p>
          <ul className="space-y-2 font-label text-sm">
            <li>
              <span className="text-[#a098b0]">WhatsApp:</span>{" "}
              <a
                href="https://wa.me/5511995955869"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#00ffcc] hover:underline"
              >
                (11) 99595-5869
              </a>
            </li>
            <li>
              <span className="text-[#a098b0]">E-mail:</span>{" "}
              <a
                href="mailto:suporte@taketakeia.com.br"
                className="text-[#00ffcc] hover:underline"
              >
                suporte@taketakeia.com.br
              </a>
            </li>
          </ul>
        </section>

        <div className="border-t border-[#1a1a2e] pt-8 mt-16">
          <p className="text-[#a098b0] text-xs font-label text-center">
            Takashi Solucoes SAAS &mdash; Pulse Reader &copy; {new Date().getFullYear()}. Todos os
            direitos reservados.
          </p>
        </div>
      </div>
    </div>
  );
}
