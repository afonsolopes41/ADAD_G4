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
  let [movie, setMovie] = useState([]);

  const getMovie = async (id) => {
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
      setMovie(data);

    } catch (error) {
      console.error('Error:', error);
    }
  }


  useEffect(() => {
    let id = params.id;
    console.log(id);
    getMovie(id);

  }, [params.id]);

  return (
    <div className="container pt-5 pb-5">
      <h2>{movie.titulo}</h2>

      <h4>Details</h4>

      <p><strong>ID:</strong> {movie.id}</p>
      <p><strong>Genre:</strong> {movie.genero}</p>
      <p><strong>Release year:</strong> {movie.ano_lancamento}</p>
      <p><strong>Director:</strong> {movie.realizador}</p>
      <p><strong>Duration:</strong> {movie.duracao_min} min</p>
      <p><strong>Language:</strong> {movie.idioma}</p>
      <p><strong>IMDb rating:</strong> {movie.classificacao_imdb}/10</p>
      <p><strong>Box office:</strong> {movie.bilheteira_milhoes_usd} million USD</p>
      <p><strong>Average score:</strong> {movie.averageScore}/5</p>
    </div>
  )
}
