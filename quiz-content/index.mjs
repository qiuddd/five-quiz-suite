import {love,loveQuestions} from './love.mjs';
import {questions,dimensions,reportFrom} from '../bank.mjs';
import {dating} from './dating.mjs';
import {city} from './city.mjs';
import {history} from './history.mjs';
const quizzes=new Map([
 ['talent',{id:'talent',questions,dimensions,buildReport:reportFrom}],
 ...[dating,city,history,love].map(quiz=>[quiz.id,quiz])
]);
export function quizFor(id){return quizzes.get(id);}
export function questionBank(quiz){
 if(quiz.id==='love')return loveQuestions(quiz.questions);
 return quiz.questions.map(({correct,id,type,dimension,scene,title,options,multi})=>({id,type,dimension,scene,title,options,multi:multi??(type==='bubble'?{min:2,max:2}:undefined)}));
}
