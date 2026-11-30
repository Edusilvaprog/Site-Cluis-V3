import test from 'node:test';
import assert from 'node:assert/strict';
import { matchFaq } from './chatFaq';

const id = (q: string) => matchFaq(q)?.id ?? null;

test('botões de pergunta rápida caem na resposta certa', () => {
  assert.equal(id('Quem pode comprar?'), 'quem-pode-comprar');
  assert.equal(id('Quais fábricas vocês representam?'), 'fabricas');
  assert.equal(id('Vocês atendem minha cidade?'), 'cidades');
  assert.equal(id('Como peço um orçamento?'), 'orcamento');
});

test('assuntos sensíveis vencem o nome do produto', () => {
  assert.equal(id('Quanto custa o rolo de lã 23 cm?'), 'preco');
  assert.equal(id('Qual o prazo de entrega da mangueira?'), 'prazo');
  assert.equal(id('Posso comprar sendo pessoa física?'), 'pessoa-fisica');
  assert.equal(id('Tem fechadura que não enferruja no litoral?'), 'maresia');
  assert.equal(id('Quem emite a nota fiscal?'), 'nota-fiscal');
  assert.equal(id('Qual o pedido mínimo?'), 'pedido-minimo');
  assert.equal(id('Qual a garantia da fechadura digital?'), 'garantia');
  assert.equal(id('Tem disjuntor em estoque?'), 'estoque');
});

test('produtos de cada fábrica', () => {
  assert.equal(id('vocês tem trincha?'), 'roma');
  assert.equal(id('tem disjuntor bipolar?'), 'soprano');
  assert.equal(id('vende luva de EPI?'), 'carbografite');
  assert.equal(id('tem eletroduto corrugado?'), 'pabovi');
});

test('cidade atendida citada pelo nome', () => {
  const r = matchFaq('Vocês atendem Pariquera-Açu?');
  assert.equal(r?.id, 'cidade-atendida');
  assert.match(r!.answer, /Pariquera-Açu/);
  assert.match(r!.answer, /Vale do Ribeira/);
  assert.equal(id('atendem em santos'), 'cidade-atendida');
});

test('saudação só em mensagem curta; pergunta desconhecida vai para a IA', () => {
  assert.equal(id('Oi, bom dia!'), 'saudacao');
  assert.equal(id('obrigado'), 'agradecimento');
  assert.equal(id('Qual a previsão do tempo amanhã?'), null);
});
