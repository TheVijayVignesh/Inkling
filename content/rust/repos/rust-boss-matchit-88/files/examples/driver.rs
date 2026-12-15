// Inkling's own driver, not upstream code. A small web app registers a profile page for users and one for teams.
// Each route has a static prefix before its parameter in the same segment (`user-{id}`, `team-{id}`), then more
// path after it. The two routes cannot match the same URL, so both should register. Then it routes three URLs.
use matchit::Router;

fn main() {
    let mut router = Router::new();
    for route in ["/user-{id}/profile", "/team-{id}/profile", "/about"] {
        match router.insert(route, route) {
            Ok(()) => println!("insert {:<20} ok", route),
            Err(e) => println!("insert {:<20} error: {}", route, e),
        }
    }
    for path in ["/user-7/profile", "/team-42/profile", "/about"] {
        match router.at(path) {
            Ok(m) => println!("match  {:<20} -> {} (id = {})", path, m.value, m.params.get("id").unwrap_or("-")),
            Err(e) => println!("match  {:<20} -> error: {}", path, e),
        }
    }
}
