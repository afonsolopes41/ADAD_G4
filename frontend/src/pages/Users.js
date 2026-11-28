import React, { useState, useEffect } from "react";
import UserCard from "../components/UserCard";

// O backend nunca devolve mais de 20 utilizadores por pedido
const LIMIT = 20;

export default function Users() {
  const [users, setUsers] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Vai buscar os utilizadores ao backend quando a página abre
  // e sempre que o valor de "page" muda
  useEffect(() => {
    async function getUsers() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(
          `http://localhost:3000/users?page=${page}&limit=${LIMIT}`
        );
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Request failed");
        }
        setUsers(data);
      } catch (err) {
        setError(err.message);
      }
      setLoading(false);
    }

    getUsers();
  }, [page]);

  function previousPage() {
    setPage(page - 1);
  }

  function nextPage() {
    setPage(page + 1);
  }

  // transforma o array de utilizadores num array de cartões
  const cards = users.map((user) => <UserCard key={user._id} user={user} />);

  return (
    <div className="container pt-5 pb-5">
      <h2>Users</h2>

      {loading && <p>Loading...</p>}
      {error && <p className="text-danger">Could not load users: {error}</p>}
      {!loading && !error && users.length === 0 && <p>No users found.</p>}

      <div className="d-flex flex-wrap justify-content-around">{cards}</div>

      <div className="d-flex justify-content-center align-items-center gap-3 mt-3">
        <button
          className="btn btn-outline-secondary"
          disabled={page === 1 || loading}
          onClick={previousPage}
        >
          Previous
        </button>
        <span>Page {page}</span>
        <button
          className="btn btn-outline-secondary"
          disabled={users.length < LIMIT || loading}
          onClick={nextPage}
        >
          Next
        </button>
      </div>
    </div>
  );
}
