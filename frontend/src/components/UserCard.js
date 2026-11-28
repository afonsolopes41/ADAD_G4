import { Link } from "react-router-dom";

// Recebe um utilizador por props e desenha o cartão dele
export default function UserCard({ user }) {
  // utilizadores criados com POST podem não ter avaliações nem id numérico
  const reviews = user.avaliacoes ? user.avaliacoes.length : 0;

  return (
    <div className="card mb-3" style={{ width: "18rem" }}>
      <div className="card-body">
        <h5 className="card-title">{user.nome}</h5>
        <p className="card-text">
          id: {user.id || user._id}
          <br />
          reviews: {reviews}
        </p>
        <Link to={`/user/${user._id}`} className="btn btn-outline-primary">
          Open User
        </Link>
      </div>
    </div>
  );
}
