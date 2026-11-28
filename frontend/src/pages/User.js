import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";

export default function User() {
  const { id } = useParams(); // o :id que está no endereço /user/:id
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleted, setDeleted] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  // Vai buscar o utilizador ao backend quando a página abre
  // e sempre que o "id" do endereço muda
  useEffect(() => {
    async function getUser() {
      setLoading(true);
      setError(null);
      setUser(null);
      try {
        const response = await fetch(`http://localhost:3000/users/${id}`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Request failed");
        }
        setUser(data);
      } catch (err) {
        setError(err.message);
      }
      setLoading(false);
    }

    getUser();
  }, [id]);

  // Apaga o utilizador no backend depois de pedir confirmação
  async function deleteUser() {
    if (!window.confirm("Delete this user? This cannot be undone.")) {
      return;
    }
    setDeleteError(null);
    try {
      const response = await fetch(`http://localhost:3000/users/${id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Request failed");
      }
      setDeleted(true);
    } catch (err) {
      setDeleteError(err.message);
    }
  }

  // Enquanto carrega, se deu erro ou se o utilizador foi apagado,
  // mostra só uma mensagem. Daqui para baixo, "user" já tem dados.
  if (loading) {
    return (
      <div className="container pt-5">
        <p>Loading...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container pt-5">
        <Link to="/users">&larr; Back to users</Link>
        <p className="text-danger mt-3">Could not load user: {error}</p>
      </div>
    );
  }

  if (deleted) {
    return (
      <div className="container pt-5">
        <p>User deleted.</p>
        <Link to="/users">&larr; Back to users</Link>
      </div>
    );
  }

  // utilizadores criados com POST podem não ter avaliações
  const reviews = user.avaliacoes ? user.avaliacoes.length : 0;

  // percorre todos os campos do utilizador e cria um <li> para cada um.
  // Só entram os valores simples (texto, números, true/false): as listas
  // (avaliacoes, top3) e objetos aninhados são "object" e ficam de fora.
  const details = [];
  for (const key in user) {
    if (typeof user[key] !== "object") {
      details.push(
        <li className="list-group-item" key={key}>
          <strong>{key}:</strong> {String(user[key])}
        </li>
      );
    }
  }

  // transforma o top3 num array de elementos <li>
  const top3List = user.top3.map((item) => (
    <li className="list-group-item" key={item.filme._id}>
      <div className="d-flex justify-content-between">
        <div>
          <strong>{item.filme.titulo}</strong>
          <span className="text-muted"> · {item.filme.genero}</span>
          <div className="small">{item.comentario}</div>
          <div className="small text-muted">{item.data}</div>
        </div>
        <span className="badge bg-primary align-self-start">{item.nota} / 5</span>
      </div>
    </li>
  ));

  let top3Content = <p className="text-muted">This user has no rated movies yet.</p>;
  if (user.top3.length > 0) {
    top3Content = <ul className="list-group">{top3List}</ul>;
  }

  let deleteMessage = null;
  if (deleteError) {
    deleteMessage = <p className="text-danger mt-3">Could not delete user: {deleteError}</p>;
  }

  return (
    <div className="container pt-5 pb-5">
      <Link to="/users">&larr; Back to users</Link>

      <h2 className="mt-3">{user.nome}</h2>

      {deleteMessage}
      <button className="btn btn-danger" onClick={deleteUser}>
        Delete user
      </button>

      <h5 className="mt-4">Details</h5>
      <ul className="list-group mb-4">
        {details}
        <li className="list-group-item">
          <strong>reviews:</strong> {reviews}
        </li>
      </ul>

      <h5>Top 3 rated movies</h5>
      {top3Content}
    </div>
  );
}
