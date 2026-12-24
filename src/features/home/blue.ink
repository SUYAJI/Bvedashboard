// What Blue says on the member's home, and what the member can say back. Tags after a line tell
// the page what to do: who the line is about, where the agreement stands, and what gets settled.
VAR role = "Connector"
VAR said = ""
VAR circulation = ""
VAR growth = 0
VAR cooperation = 0
VAR done_session = false
VAR done_match = false
VAR done_shift = false
VAR done_cosign = false

-> hub

=== hub ===
{ said != "" and not done_session: -> session }
{ not done_match: -> match }
{ not done_shift: -> shift }
{ not done_cosign: -> cosign }
-> clear

=== session ===
In tonight’s session you said “{said}” Two people in Open Kitchen fit that. # card:From tonight’s session # who:mara # flow:Intent
It is saved to your perspective and only you can see it so far.
+ [Open it to your pod]
    ~ done_session = true
    Shared with the eight people in the Montavilla pod. They can see it now. # sign:Offer # settle:session
    -> next
+ [Keep it private]
    ~ done_session = true
    It stays with you. Say the word when you want it seen. # settle:session
    -> next

=== match ===
Imani needs two people for Saturday prep. You have Saturday mornings. # card:A match in your pod # who:imani # flow:Offer
I drafted the offer from what you both said. Nothing is sent until you agree.
- (ask)
+ [Offer Saturday]
    ~ done_match = true
    Signed by you and Imani. Saturday at 9:00, Open Kitchen. It is on your Saturday. # sign:Agreement # settle:match
    -> next
+ [Not this week]
    ~ done_match = true
    Understood. I let Imani know and I am asking Tomás instead. # settle:match
    -> next
* [Why me?]
    You told me Saturday mornings are free, and Imani asked for people who can keep a prep line moving. A {role} is who she is short of.
    -> ask

=== shift ===
Four of your pod have co-signed your tool library shift. One more and the credits are yours. # card:Your Tuesday shift # who:dario # flow:Task
Dario was there on Tuesday and has not signed yet.
- (ask)
+ [Nudge Dario]
    ~ done_shift = true
    Dario co-signed. Five of eight. Twelve credits are yours. # sign:Evidence # settle:shift # credits:12
    -> next
+ [Leave it for now]
    ~ done_shift = true
    I will leave it. It stays open until the end of the cycle. # settle:shift
    -> next
* [Why does it need five?]
    Your pod set that rule itself: more than half of eight have to say the work happened before credits exist. Nobody outside the pod decides it.
    -> ask

=== cosign ===
Hana drove the Saturday van run and you were on it. She needs one more signature. # card:Hana needs your signature # who:hana # flow:Task
- (ask)
+ [Co-sign for Hana]
    ~ done_cosign = true
    You co-signed. Five of eight. Nine credits went to Hana. # sign:Evidence # settle:cosign
    -> next
+ [I was not there]
    ~ done_cosign = true
    Thank you for saying so. I have asked Priya, who was. # settle:cosign
    -> next

=== next ===
+ [What is next?] -> hub
+ [What have you noticed?] -> noticed

=== noticed ===
Three things from this cycle. # card:Blue noticed
{circulation} has circulated locally, up {growth}% on the last cycle.
{cooperation}% of agreements now cross between pods, which is new.
And your pod is short of a {role} for two things. That is why I keep coming to you.
+ [Back to what is waiting] -> hub

=== clear ===
Your pod is in sync. I will bring the next thing when someone needs you. # card:Nothing waiting
+ [What have you noticed?] -> noticed
