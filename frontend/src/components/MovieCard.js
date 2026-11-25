import Button from 'react-bootstrap/Button';
import Card from 'react-bootstrap/Card';

function MovieCard(props) {
  return (
    <Card style={{ width: '18rem' }} className="mb-3">
      <Card.Body>
        <Card.Title>{props.titulo}</Card.Title>
        <Card.Text>
          id: {props.id}<br />
          Genre: {props.genero}<br />
          Release year: {props.ano_lancamento}<br />
          IMDb rating: {props.classificacao_imdb}/10
        </Card.Text>
        {/* <Button href={"/movie/" + props.id} variant="outline-primary">Open Movie</Button> */}
        <Button href={"/movie/" + props._id} variant="outline-primary">Open Movie</Button>
      </Card.Body>
    </Card>
  );
}

export default MovieCard;
