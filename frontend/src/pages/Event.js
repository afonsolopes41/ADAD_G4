import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { openContractCall } from '@stacks/connect';
import {
  bufferCV,
} from '@stacks/transactions';
import { utf8ToBytes } from '@stacks/common';
import { userSession } from '../auth';
const bytes = utf8ToBytes('foo');
const bufCV = bufferCV(bytes);

export default function App() {
  let params = useParams();
  let [event, setEvent] = useState([]);

  const getEvent = async (id) => {
    try {
      const response = await fetch('http://localhost:3000/movies/' + id, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Error loading movie');
      }

      console.log(data);
      setEvent(data);

    } catch (error) {
      console.error('Error:', error);
    }
  }


  useEffect(() => {
    let id = params.id;
    console.log(id);
    getEvent(id);

  }, [params.id]);

  return (
    <div className="container pt-5 pb-5">
      <h2>{event.titulo}</h2>

      <h4>Details</h4>

      <p><strong>ID:</strong> {event.id}</p>
      <p><strong>Genre:</strong> {event.genero}</p>
      <p><strong>Release year:</strong> {event.ano_lancamento}</p>
      <p><strong>Director:</strong> {event.realizador}</p>
      <p><strong>Duration:</strong> {event.duracao_min} min</p>
      <p><strong>Language:</strong> {event.idioma}</p>
      <p><strong>IMDb rating:</strong> {event.classificacao_imdb}/10</p>
      <p><strong>Box office:</strong> {event.bilheteira_milhoes_usd} million USD</p>
      <p><strong>Average score:</strong> {event.averageScore}/5</p>
    </div>
  )
}
