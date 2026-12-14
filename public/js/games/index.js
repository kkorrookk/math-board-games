// 게임 등록부. 새 게임을 추가하려면:
//  1) 이 폴더에 파일을 만들고 (tictactoe.js 참고) 규칙 엔진(setup/move)과 화면(view)을 작성
//  2) 아래 import 와 LIST 에 추가
import tictactoe from './tictactoe.js';
import notakto from './notakto.js';
import connect4 from './connect4.js';
import teeko from './teeko.js';
import picaria from './picaria.js';
import dotsboxes from './dotsboxes.js';
import hex from './hex.js';
import chomp from './chomp.js';
import domineering from './domineering.js';
import cram from './cram.js';
import dodgem from './dodgem.js';
import pig from './pig.js';
import mancala from './mancala.js';
import yahtzee from './yahtzee.js';
import hexapawn from './hexapawn.js';
import mutorere from './mutorere.js';
import toadsfrogs from './toadsfrogs.js';
import clobber from './clobber.js';
import pegsolitaire from './pegsolitaire.js';
import hare from './hare.js';
import alquerque from './alquerque.js';
import morris from './morris.js';
import cutcake from './cutcake.js';
import lgame from './lgame.js';
import farkle from './farkle.js';
import crownanchor from './crownanchor.js';
import chamgonu from './chamgonu.js';
import wellgonu from './wellgonu.js';
import pumpkingonu from './pumpkingonu.js';
import bikegonu from './bikegonu.js';
import surakarta from './surakarta.js';
import baghchal from './baghchal.js';
import hackenbush from './hackenbush.js';
import bluered from './bluered.js';
import shannon from './shannon.js';
import havannah from './havannah.js';
import dobutsu from './dobutsu.js';
import backgammon from './backgammon.js';
import onyx from './onyx.js';
import simpei from './simpei.js';
import morpion from './morpion.js';

const LIST = [tictactoe, notakto, connect4, teeko, picaria, morris, simpei, morpion, dotsboxes, hex, havannah, onyx, shannon, pig, yahtzee, farkle, crownanchor, backgammon, alquerque, pegsolitaire, wellgonu, pumpkingonu, chamgonu, bikegonu, surakarta, dodgem, hexapawn, mutorere, hare, chomp, hackenbush, domineering, toadsfrogs, cutcake, clobber, bluered, cram, mancala, lgame, dobutsu, baghchal];
export const GAMES = Object.fromEntries(LIST.map((g) => [g.id, g]));

export const CATEGORIES = ['한 줄 만들기 게임', '연결 게임', '주사위 게임', '섬멸 게임', '막기 게임', '님 게임과 그 변형 게임', '당파 게임', '기타 수학 게임', '예능 속 수학 게임'];

// 업로드된 자료에 있지만 아직 구현하지 않은 게임 (화면에 '준비 중'으로 표시)
export const COMING = [];
