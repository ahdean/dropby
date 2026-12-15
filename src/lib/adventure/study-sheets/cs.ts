import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  cs: String.raw`
# Binary, algorithms, data structures, and what computers can't do.
## Binary
| Place | 128 | 64 | 32 | 16 | 8 | 4 | 2 | 1
| 11 = | 0 | 0 | 0 | 0 | 1 | 0 | 1 | 1
f: 1011₂ = 1×8 + 0×4 + 1×2 + 1×1 = 11 | each place worth twice the one to its right
f: n bits → 2ⁿ values | a byte (8 bits): 2⁸ = 256 values, 0 to 255
| Unit | Size
| bit | 0 or 1
| byte | 8 bits
| kilobyte (KB) | 1,000 bytes (KiB: 1,024)
| megabyte · gigabyte · terabyte | 10⁶ · 10⁹ · 10¹² bytes
- Hexadecimal: 0–9, A–F; one hex digit = 4 bits: FF = 255
- Text as numbers: **ASCII** 'A' = 65, 'a' = 97 · **Unicode** covers almost every script and emoji, usually as UTF-8
## Logic
| A | B | A AND B | A OR B | NOT A
| 0 | 0 | 0 | 0 | 1
| 0 | 1 | 0 | 1 | 1
| 1 | 0 | 0 | 1 | 0
| 1 | 1 | 1 | 1 | 0
- **Boolean** logic (George Boole): true/false; AND, OR, NOT gates from transistors are every computer's bottom layer
## How fast? Big-O
| Big-O | Name | E.g.
| O(1) | constant | array lookup by index; hash table on average
| O(log n) | logarithmic | binary search: a million items in ~20 checks (2²⁰ ≈ 10⁶)
| O(n) | linear | linear search: check one by one
| O(n log n) | linearithmic | merge sort (the best comparison sorts can do)
| O(n²) | quadratic | bubble sort; comparing every pair
| O(2ⁿ) | exponential | trying every subset
plot: log(x)*3; x; x*log(x)*0.7; x^2/10 [1,20] [0,40] | how the costs grow
## Data structures
| Structure | Order | Like
| Stack | last in, first out (LIFO) | a pile of plates; the call stack
| Queue | first in, first out (FIFO) | a line at a shop
| Array | by index, from 0 | numbered boxes
| Hash table | by key, ~constant time | a dictionary
| Tree | hierarchy | folders
- Arrays start at index **0**: how many steps from the start
## Algorithms
- **Binary search**: sorted list only; look in the middle, go left or right
- **Merge sort**: halve, sort each half, merge: n log n
t: Recursion :: a function calling itself on a smaller problem, with a base case: n! = n × (n − 1)!, 0! = 1
- **Dijkstra's algorithm** (1956): shortest routes from one point to all others in a network (maps, routing)
## Limits
- **The halting problem** (Turing, 1936): no program can always tell whether another will stop or run forever
- **P vs NP**: can every problem whose answers are quick to check also be solved quickly? (Most think P ≠ NP; $1 million Millennium Prize)
## Code and security
- **Compiler**: translates source code to machine code ahead of time · **interpreter**: runs it step by step
- **Public-key cryptography** (HTTPS): anyone can lock with the public key; only the private key unlocks; RSA rests on how hard it is to factor the product of two huge primes
`,

  cs2: String.raw`
# Data structures, sorting and searching, graphs, networks and databases.
## Data structures
| Structure | Access | Insert/delete | Note
| Array | O(1) by index | O(n) | the address is worked out directly
| Linked list | O(n): walk from the start | O(1) at a known spot | |
| Stack | top only | O(1) | last in, first out
| Queue | front only | O(1) | first in, first out: print jobs, web servers
| Hash table | O(1) on average | O(1) | keys hashed to slots
| Binary search tree | O(log n) if balanced | O(log n) | left smaller, right larger
| Heap (priority queue) | min (or max) at the top | O(log n) | Dijkstra, heapsort
## Sorting
| Sort | Average | Worst | Idea
| Bubble, insertion | n² | n² | swap neighbours; insert into place
| Merge sort | n log n | n log n | halve, sort, merge
| Quicksort (Tony Hoare, 1959) | n log n | n² (bad pivots) | pick a pivot, split smaller/larger, sort each
| Heapsort | n log n | n log n | build a heap, take the top
f: n(n − 1)/2 pairs = O(n²) | comparing every pair
## Graphs
t: Breadth-first search :: level by level, nearest first: shortest paths when every edge counts the same (uses a queue)
t: Depth-first search :: as deep as possible first, then back up (uses a stack)
- Dijkstra: shortest paths with weighted edges (uses a heap)
## Dynamic programming
- Solve each repeated subproblem once and remember it: naive Fibonacci repeats work exponentially; storing results makes it linear
f: F(n) = F(n − 1) + F(n − 2), remembered | memoisation
## Networks
layers: Application: HTTP, DNS, email; Transport: TCP (reliable, in order), UDP (fast); Internet: IP (addresses and routes packets); Link: Ethernet, Wi-Fi | the internet's layers
- **IP** gets packets to the right machine; **TCP** makes sure they all arrive, in order
- **DNS**: names like example.com → IP addresses; the internet's phone book
## Databases
- **SQL** queries relational databases (Edgar Codd, 1970): tables of rows and columns
f: SELECT name FROM users WHERE age > 30 ORDER BY name;
| SQL | Does
| SELECT · FROM · WHERE | which columns, which table, which rows
| JOIN | combine tables on matching keys
| GROUP BY | aggregate (COUNT, SUM, AVG)
| INSERT · UPDATE · DELETE | change data
## Concurrency
t: Race condition :: the result depends on unpredictable timing: two threads adding to one counter can lose updates
- Locks (mutexes) prevent it · deadlock: two threads each waiting for the other's lock
`,

  cs3: String.raw`
# What computers can do: computation theory, cryptography and big systems.
## Models of computation
layers: Finite automata: regular expressions (no memory beyond a state); Pushdown automata: a stack: balanced brackets, programming-language grammar; Turing machines: a tape: anything computable | the Chomsky hierarchy, weakest at the top
t: Turing machine :: an imaginary machine with a tape and simple rules that can compute anything computable (Turing, 1936)
t: Church–Turing thesis :: anything an algorithm can compute, a Turing machine can: a thesis tying the informal "effective method" to a formal model
- A regex can't check balanced brackets: that needs a stack
## Complexity
| Class | Means
| P | solvable quickly (in polynomial time)
| NP | answers checkable quickly
| NP-complete | in NP, and every NP problem reduces to it: solve one fast, solve all (SAT, the travelling salesman's decision problem)
| NP-hard | at least as hard as NP-complete
venn: P; NP-complete; sorting, shortest paths; NP (if P ≠ NP); SAT, travelling salesman | if P ≠ NP
## Cryptography
t: Cryptographic hash :: one-way; for passwords also salted and deliberately slow (bcrypt), so a stolen database doesn't reveal them
t: Diffie–Hellman (1976) :: two people agree a shared secret over a public line; rests on the discrete logarithm being hard
f: A = gᵃ mod p ;  B = gᵇ mod p ;  secret = Bᵃ = Aᵇ = g^{ab} mod p
- **Shor's algorithm**: a big enough quantum computer could factor huge numbers fast and break RSA: hence post-quantum cryptography
## Big systems
t: CAP theorem :: when the network splits, a distributed database must choose consistency or availability (it can't have both with partition tolerance)
t: Byzantine generals :: agreeing when some participants may be faulty or lying; with unsigned messages possible only if fewer than ⅓ are traitors (blockchains face it)
t: Bloom filter :: says "definitely not in the set" or "probably in": false positives, never false negatives
## Speed-ups
f: speed-up ≤ {1 // s + (1 − s)/N} | Amdahl's law: s the serial fraction; 10% serial caps it at 10×
- **Moore's law** (1965, revised 1975): transistors per chip double about every 2 years; clock speeds stalled ~2005, so chips added cores
## Pioneers
line: 1843 Ada Lovelace's notes: the first program; 1936 Turing's machine and the halting problem; 1945 von Neumann's stored-program design; 1956 Dijkstra's algorithm; 1959 Hoare's quicksort; 1970 Codd's relational databases; 1971 Cook: NP-completeness; 1976 Diffie–Hellman; 1977 RSA; 1994 Shor's algorithm
`,
};

export default sheets;
