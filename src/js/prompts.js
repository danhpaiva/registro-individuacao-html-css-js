// ========================================
// CATÁLOGO DE PROMPTS (PERSONA, SOMBRA, LIMITES)
// ========================================

(function (global) {
  'use strict';

  var CATEGORY_LABELS = {
    persona: 'Persona',
    sombra: 'Sombra',
    limites: 'Limites'
  };

  // Alternância fixa: persona -> sombra -> limites (27 perguntas)
  var PROMPTS = [
    {
      id: 'persona-01',
      category: 'persona',
      text: 'Onde eu quis parecer forte em vez de ser honesto?',
      hint: 'Pense em uma conversa recente em que você minimizou cansaço, dúvida ou medo só para manter a postura.'
    },
    {
      id: 'sombra-01',
      category: 'sombra',
      text: 'O que eu evitei admitir hoje?',
      hint: 'Pode ser algo pequeno: um incômodo, uma inveja rápida, uma preguiça ou uma vontade que não combina com sua imagem.'
    },
    {
      id: 'limites-01',
      category: 'limites',
      text: 'Que limite eu adiei hoje?',
      hint: 'Note se você disse “tudo bem” quando queria dizer “agora não” ou “preciso pensar”.'
    },
    {
      id: 'persona-02',
      category: 'persona',
      text: 'Que papel eu vesti hoje no automático?',
      hint: 'O solucionador, o cara calado, o sempre disponível, o engraçado? Funcionou ou só cansou?'
    },
    {
      id: 'sombra-02',
      category: 'sombra',
      text: 'O que me irritou em alguém hoje — e onde isso também aparece em mim?',
      hint: 'Sem se condenar: irritação desproporcional costuma apontar algo que a gente reprime ou cobra demais de si.'
    },
    {
      id: 'limites-02',
      category: 'limites',
      text: 'Onde eu gastei energia que não era minha para gastar?',
      hint: 'Um problema de terceiro, uma discussão sem saída ou uma expectativa que ninguém pediu diretamente.'
    },
    {
      id: 'persona-03',
      category: 'persona',
      text: 'Se eu não precisasse impressionar ninguém hoje, o que faria diferente?',
      hint: 'Observe escolhas de trabalho, gasto, resposta rápida ou jeito de falar.'
    },
    {
      id: 'sombra-03',
      category: 'sombra',
      text: 'Qual desculpa elegante eu usei para não agir?',
      hint: '“Estou sem tempo”, “não é o momento”, “depois eu vejo” — qual delas esconde receio ou cansaço real?'
    },
    {
      id: 'limites-03',
      category: 'limites',
      text: 'O que eu aceitei hoje só para evitar um clima desconfortável?',
      hint: 'O silêncio também cobra um preço depois. Registrar ajuda a perceber quando ele se repete.'
    },
    {
      id: 'persona-04',
      category: 'persona',
      text: 'Em que momento eu fui educado demais e claro de menos?',
      hint: 'Às vezes suavizamos tanto uma mensagem que a outra pessoa nem percebe o que de fato precisamos.'
    },
    {
      id: 'sombra-04',
      category: 'sombra',
      text: 'Que emoção eu tentei abafar mantendo a cabeça ocupada?',
      hint: 'Celular, trabalho extra, notícias, comida ou tarefa boba — o que ficava esperando se você parasse cinco minutos?'
    },
    {
      id: 'limites-04',
      category: 'limites',
      text: 'Que pedido eu deveria ter feito hoje e engoli?',
      hint: 'Pedir ajuda, prazo, espaço ou clareza não diminui ninguém.'
    },
    {
      id: 'persona-05',
      category: 'persona',
      text: 'Qual parte do meu dia foi só para cumprir expectativa alheia?',
      hint: 'Nem tudo precisa ser mudado já; o primeiro passo é diferenciar o que você escolheu do que só herdou.'
    },
    {
      id: 'sombra-05',
      category: 'sombra',
      text: 'Onde eu me defendi rápido demais hoje?',
      hint: 'Quando a resposta sai armada antes de você ouvir direito, o que estava sendo protegido?'
    },
    {
      id: 'limites-05',
      category: 'limites',
      text: 'Onde meu corpo avisou que já era hora de parar?',
      hint: 'Ombro travado, respiração curta, impaciência súbita, cabeça pesada ou sono atrasado.'
    },
    {
      id: 'persona-06',
      category: 'persona',
      text: 'Que verdade simples eu compliquei para soar mais seguro?',
      hint: 'Experimente resumir em uma frase crua o que você estava tentando dizer.'
    },
    {
      id: 'sombra-06',
      category: 'sombra',
      text: 'Que ressentimento pequeno eu carreguei sem falar nada?',
      hint: 'Coisas não ditas costumam virar ironia, distância ou explosão fora de hora.'
    },
    {
      id: 'limites-06',
      category: 'limites',
      text: 'Qual foi o “não” mais honesto que eu consegui dar — ou que quase dei?',
      hint: 'Mesmo se não conseguiu dizer hoje, anotar como você teria dito já prepara terreno.'
    },
    {
      id: 'persona-07',
      category: 'persona',
      text: 'Quando eu fingi que estava tudo bem quando não estava?',
      hint: 'Você não precisa expor tudo para todo mundo; basta parar de mentir para si mesmo.'
    },
    {
      id: 'sombra-07',
      category: 'sombra',
      text: 'O que eu controlei demais hoje — e do que eu tinha medo se soltasse?',
      hint: 'Perfecionismo, microgestão ou checar tudo duas vezes costumam esconder insegurança prática.'
    },
    {
      id: 'limites-07',
      category: 'limites',
      text: 'Que compromisso eu mantive por inércia?',
      hint: 'Um grupo, um favor recorrente, um hábito ou um projeto que já perdeu o sentido.'
    },
    {
      id: 'persona-08',
      category: 'persona',
      text: 'Que elogio ou validação eu busquei sem perceber?',
      hint: 'Não há problema em gostar de reconhecimento; só vale notar quando ele começa a dirigir suas decisões.'
    },
    {
      id: 'sombra-08',
      category: 'sombra',
      text: 'Se alguém visse só minhas atitudes de hoje, o que diria que é prioridade para mim?',
      hint: 'Compare o que você diz que valoriza com o tempo e a atenção realmente gastos.'
    },
    {
      id: 'limites-08',
      category: 'limites',
      text: 'Onde eu confundi estar disponível o tempo todo com ser leal?',
      hint: 'Presença de verdade tem contorno; estar sempre de plantão costuma gerar desgaste silencioso.'
    },
    {
      id: 'persona-09',
      category: 'persona',
      text: 'O que eu deixei de dizer por medo de parecer fraco, chato ou exagerado?',
      hint: 'Escreva a frase bruta aqui primeiro. Ela não precisa sair daqui agora.'
    },
    {
      id: 'sombra-09',
      category: 'sombra',
      text: 'Que história eu estou contando a mim mesmo para ficar no mesmo lugar?',
      hint: 'Se você ouvisse um amigo dizendo essa frase, acreditaria nela ou faria uma pergunta incômoda?'
    },
    {
      id: 'limites-09',
      category: 'limites',
      text: 'O que precisa ficar fora de amanhã para o dia ser minimamente inteiro?',
      hint: 'Escolha uma coisa só para tirar da fila ou adiar sem culpa.'
    }
  ];

  function getCategoryLabel(category) {
    return CATEGORY_LABELS[category] || 'Reflexão';
  }

  function hashDate(dateStr) {
    var str = String(dateStr || '');
    var parts = str.split('-');
    if (parts.length === 3) {
      var year = parseInt(parts[0], 10);
      var month = parseInt(parts[1], 10);
      var day = parseInt(parts[2], 10);
      if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
        // Número sequencial determinístico em UTC para alternar categorias dia a dia
        var utcDays = Math.floor(Date.UTC(year, month - 1, day) / 86400000);
        return Math.abs(utcDays);
      }
    }
    var acc = 0;
    for (var i = 0; i < str.length; i += 1) {
      acc = (acc * 31 + str.charCodeAt(i)) % 100000;
    }
    return Math.abs(acc);
  }

  function getIndexById(promptId) {
    for (var i = 0; i < PROMPTS.length; i += 1) {
      if (PROMPTS[i].id === promptId) {
        return i;
      }
    }
    return -1;
  }

  function getPromptById(promptId) {
    var idx = getIndexById(promptId);
    return idx >= 0 ? PROMPTS[idx] : null;
  }

  function getPromptForDate(dateStr) {
    var idx = hashDate(dateStr) % PROMPTS.length;
    return PROMPTS[idx];
  }

  function getNextPrompt(currentId) {
    var idx = getIndexById(currentId);
    if (idx < 0) {
      return PROMPTS[0];
    }
    return PROMPTS[(idx + 1) % PROMPTS.length];
  }

  function getAllPrompts() {
    return PROMPTS.slice();
  }

  global.IndividuacaoPrompts = {
    getAll: getAllPrompts,
    getById: getPromptById,
    getForDate: getPromptForDate,
    getNext: getNextPrompt,
    getCategoryLabel: getCategoryLabel
  };
})(window);
