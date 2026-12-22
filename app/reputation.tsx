import { getContact } from "./business";
import { Animated } from "./design-motion";
import { ActionLink, ResponsiveArtwork, SectionLabel } from "./ui";

const reasons = [
  ["Atención en Rosario, cara a cara", "Oficina en Cafferata 346: podés venir, llamar o escribirnos.", "reasonOne"],
  ["En la ciudad desde 2006", "Veinte años instalando y manteniendo sistemas de seguridad.", "reasonTwo"],
  ["Un solo proveedor para todo", "Alarmas, cámaras, accesos, incendio y porteros, en casas, comercios, edificios y empresas.", "reasonThree"],
  ["Asesoramiento antes de vender", "Relevamos tu propiedad y te explicamos cada opción.", "reasonFour"],
] as const;

const reviews = [
  ["Virginia S.", "Edificio", "Muy conforme con el servicio. Hace varios años que cuento con cámaras en el edificio donde vivo y luego incorporamos llave electromagnética.", "reviewOne"],
  ["Susana S.", "Atención", "Atención al cliente con mucha paciencia y claridad a todas mis inquietudes. Ahora nos sentimos más seguros.", "reviewTwo"],
  ["Agustín C.", "Soporte", "Me ayudó de principio a fin con un problema que tuve. En todo momento sentí que realmente me quería ayudar.", "reviewThree"],
] as const;

const shortReviews = [
  ["Lau G.", "Muy buena predisposición de los técnicos.", "briefOne"],
  ["Rebeca C.", "Muy amables y atentos ante cualquier duda e imprevisto.", "briefTwo"],
  ["Luján G.", "Buenos precios y muy buena calidad.", "briefThree"],
] as const;

const stars = ["starOne", "starTwo", "starThree", "starFour", "starFive"] as const;

export async function Reputation() {
  const contact = await getContact();
  return (
    <section className="reputation section" id="empresa" aria-labelledby="company-title">
      <ResponsiveArtwork name="trust-arcs" mobile="trust-arcs-mobile" className="trust-arcs" />
      <div className="container">
        <div className="split-grid reputation-top">
          <aside className="rating-card" aria-label="Calificación en Google">
            <p>Calificación en Google</p>
            <Animated animation="rating" className="rating-score">4,8</Animated>
            <div className="rating-stars" aria-hidden="true">
              {stars.map((star, index) => (
                <Animated animation={star} as="span" key={star}>
                  <ResponsiveArtwork name={`rating-star-${index + 1}`} mobile={`rating-star-mobile-${index + 1}`} />
                </Animated>
              ))}
            </div>
            <p className="rating-summary">Promedio sobre 177 reseñas de clientes.</p>
            <ActionLink href={contact.maps} variant="outline-light">Ver reseñas en Google</ActionLink>
          </aside>
          <div className="reason">
            <div className="section-intro">
              <SectionLabel>Por qué JALP</SectionLabel>
              <h2 id="company-title">Una empresa de acá, <em>con nombre y dirección.</em></h2>
            </div>
            <ol className="reason-list">
              {reasons.map(([title, detail, animation], index) => (
                <li key={title}>
                  <Animated animation={animation} className="reason-row">
                    <span className="reason-number">{String(index + 1).padStart(2, "0")}</span>
                    <h3>{title}</h3>
                    <p>{detail}</p>
                  </Animated>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <Reviews />
      </div>
    </section>
  );
}

export function Reviews() {
  return (
    <>
      <div className="review-grid">
        {reviews.map(([author, tag, quote, animation]) => (
          <Animated animation={animation} className="review-card" key={author}>
            <figure>
              <blockquote>“{quote}”</blockquote>
              <figcaption>
                <div><strong>{author}</strong><span>Reseña de Google</span></div>
                <span className="review-tag">{tag}</span>
              </figcaption>
            </figure>
          </Animated>
        ))}
      </div>
      <div className="review-grid review-grid--short">
        {shortReviews.map(([author, quote, animation]) => (
          <Animated animation={animation} className="review-short" key={author}>
            <figure><blockquote>“{quote}”</blockquote><figcaption>{author}</figcaption></figure>
          </Animated>
        ))}
      </div>
    </>
  );
}
