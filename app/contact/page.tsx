export default function ContactPage() {
  return (
    <main style={{ maxWidth: 600, margin: "0 auto", padding: "2rem 1rem" }}>
      <h1>Contact Us</h1>
      <form>
        <div style={{ display: "grid", gap: "1rem" }}>
          <label>
            Name
            <input type="text" name="name" style={{ width: "100%", padding: "0.75rem" }} />
          </label>
          <label>
            Email
            <input type="email" name="email" style={{ width: "100%", padding: "0.75rem" }} />
          </label>
          <label>
            Message
            <textarea name="message" rows={5} style={{ width: "100%", padding: "0.75rem" }} />
          </label>
          <button type="submit" style={{ padding: "0.75rem 1rem", cursor: "pointer" }}>
            Send Message
          </button>
        </div>
      </form>
    </main>
  );
}