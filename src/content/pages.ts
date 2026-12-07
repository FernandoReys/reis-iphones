// Conteúdo das páginas institucionais. Revise os textos com a realidade da loja
// (prazos, endereço, políticas) antes de publicar.

export interface InstitutionalPage {
  slug: string;
  title: string;
  description: string;
  sections: { heading?: string; paragraphs: string[] }[];
}

export const institutionalPages: InstitutionalPage[] = [
  {
    slug: "sobre",
    title: "Sobre a Reis iPhones",
    description: "Revenda independente de iPhones novos e seminovos, com atendimento presencial e garantia.",
    sections: [
      {
        paragraphs: [
          "A Reis iPhones é uma loja especializada em iPhones novos e seminovos. Nosso site serve para você escolher o aparelho com calma, ver preço e estoque atualizados e reservar a unidade que quer.",
          "O pagamento é feito sempre presencialmente, na retirada ou na entrega. Assim você confere o aparelho antes de pagar, tira dúvidas com a nossa equipe e sai com tudo configurado.",
        ],
      },
      {
        heading: "Seminovos revisados",
        paragraphs: [
          "Cada seminovo passa por revisão antes de entrar no catálogo. O estado de conservação informado no site (Excelente, Muito bom ou Bom) se refere à unidade que você reserva.",
        ],
      },
    ],
  },
  {
    slug: "como-comprar",
    title: "Como comprar",
    description: "Reserve pelo site, confirme pelo WhatsApp e pague presencialmente.",
    sections: [
      {
        heading: "1. Escolha e reserve",
        paragraphs: [
          "Escolha o modelo, a cor, a capacidade e a condição. Adicione ao carrinho e finalize a reserva com a sua conta. O aparelho fica separado para você.",
        ],
      },
      {
        heading: "2. Confirme pelo WhatsApp",
        paragraphs: [
          "Ao concluir, você pode enviar o resumo da reserva para o nosso WhatsApp com um toque. Nossa equipe confirma o horário de retirada ou a entrega.",
        ],
      },
      {
        heading: "3. Pague presencialmente",
        paragraphs: [
          "O pagamento é feito na loja ou no momento da entrega, por Pix, cartão de crédito ou débito, ou dinheiro. O site não cobra nem armazena dados de cartão.",
          "Reservas não confirmadas podem ser canceladas pela loja para liberar o estoque. Você acompanha o status em Minha conta > Meus pedidos.",
        ],
      },
    ],
  },
  {
    slug: "garantia",
    title: "Garantia",
    description: "Prazos de garantia para iPhones novos e seminovos vendidos pela Reis iPhones.",
    sections: [
      {
        paragraphs: [
          "O prazo de garantia de cada aparelho aparece na página do produto, na variação escolhida, e também no seu pedido.",
        ],
      },
      {
        heading: "iPhones novos",
        paragraphs: [
          "Aparelhos novos são vendidos lacrados, com nota fiscal, e contam com a garantia informada na página do produto.",
        ],
      },
      {
        heading: "iPhones seminovos",
        paragraphs: [
          "Seminovos têm garantia da loja pelo prazo informado na página do produto, nunca inferior aos 90 dias da garantia legal para produtos duráveis prevista no Código de Defesa do Consumidor (art. 26).",
          "A garantia cobre defeitos de funcionamento. Não cobre danos causados por queda, líquidos, mau uso ou reparos feitos por terceiros.",
        ],
      },
    ],
  },
  {
    slug: "trocas-e-devolucoes",
    title: "Trocas e devoluções",
    description: "Como funcionam trocas, devoluções e cancelamentos de reservas.",
    sections: [
      {
        heading: "Cancelamento de reserva",
        paragraphs: [
          "Enquanto o pagamento não foi feito, você pode cancelar a reserva falando com a gente pelo WhatsApp. Nada é cobrado.",
        ],
      },
      {
        heading: "Pedidos entregues no seu endereço",
        paragraphs: [
          "Em compras concluídas fora do estabelecimento, você pode desistir em até 7 dias após o recebimento (art. 49 do Código de Defesa do Consumidor). O aparelho deve ser devolvido com os acessórios que o acompanham.",
        ],
      },
      {
        heading: "Defeitos",
        paragraphs: [
          "Se o aparelho apresentar defeito dentro da garantia, entre em contato. Avaliamos o caso e fazemos o reparo, a troca ou a devolução do valor conforme o Código de Defesa do Consumidor.",
        ],
      },
    ],
  },
  {
    slug: "privacidade",
    title: "Política de privacidade",
    description: "Como a Reis iPhones trata os seus dados pessoais, de acordo com a LGPD.",
    sections: [
      {
        heading: "Quais dados coletamos",
        paragraphs: [
          "Nome, e-mail, telefone, CPF (opcional) e endereços de entrega que você informa na sua conta, além do histórico de pedidos.",
          "Não coletamos nem armazenamos dados de cartão: o pagamento é presencial.",
        ],
      },
      {
        heading: "Para que usamos",
        paragraphs: [
          "Para criar e acompanhar suas reservas, emitir nota fiscal, entregar os pedidos e falar com você sobre eles. Se você se inscrever na newsletter, enviaremos ofertas por e-mail; é possível sair a qualquer momento.",
        ],
      },
      {
        heading: "Seus direitos",
        paragraphs: [
          "Você pode consultar e corrigir seus dados em Minha conta e pedir a exclusão da conta pelos nossos canais de contato, nos termos da Lei Geral de Proteção de Dados (Lei 13.709/2018).",
        ],
      },
    ],
  },
  {
    slug: "termos",
    title: "Termos de uso",
    description: "Condições de uso do site e das reservas da Reis iPhones.",
    sections: [
      {
        paragraphs: [
          "Os preços e o estoque exibidos são atualizados pela loja e confirmados no momento da reserva. Uma reserva separa a unidade, mas a compra só é concluída com o pagamento presencial.",
          "A loja pode cancelar reservas não confirmadas ou com dados inconsistentes, avisando o cliente pelos contatos informados.",
          "iPhone é marca registrada da Apple Inc. A Reis iPhones é uma revenda independente, sem vínculo com a Apple.",
        ],
      },
    ],
  },
];

export function getInstitutionalPage(slug: string) {
  return institutionalPages.find((p) => p.slug === slug) ?? null;
}
