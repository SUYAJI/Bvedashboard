// How Blue talks on the member's home. What Blue says about each thing comes from the engine, set
// in these variables by the page before every turn. This file is the shape of the conversation:
// one thing at a time, a yes or a no, a reason when asked, and what Blue has noticed.
VAR waiting = 0
VAR line_one = ""
VAR line_two = ""
VAR yes = ""
VAR no = ""
VAR why = ""
VAR said = ""
VAR heard = ""
VAR role = "Connector"
VAR circulation = ""
VAR change = ""
VAR cooperation = 0
VAR starting = ""
VAR fits = 0
VAR in_step = ""
VAR early = false
VAR asked_why = false
VAR told_heard = false

-> hub

=== hub ===
{ heard != "" and not told_heard: -> listened }
{ waiting > 0: -> item }
-> clear

=== listened ===
~ told_heard = true
{heard} # beat:heard
+ [What else is waiting?] -> hub
+ [What have you noticed?] -> noticed

=== item ===
~ asked_why = false
{line_one} # beat:item
{line_two}
- (ask)
+ [{yes}] -> agreed
+ [{no}] -> passed
+ {why != "" and not asked_why} [Why me?]
    ~ asked_why = true
    {why}
    -> ask

=== agreed ===
{said} # result:yes
-> next

=== passed ===
{said} # result:no
-> next

=== next ===
+ [What is next?] -> hub
+ [What have you noticed?] -> noticed

=== noticed ===
{ early:
    It is early, and nobody has agreed anything yet. # beat:noticed
    {starting}
- else:
    Three things from this cycle. # beat:noticed
    {circulation} has moved between neighbors so far, {change}.
    {cooperation}% of agreements cross from one pod to another.
}
{ fits > 0: {fits} open asks around the cohort fit a {role}. That is why I keep coming to you. | Nothing open right now needs a {role} in particular. }
+ [Back to what is waiting] -> hub

=== clear ===
{in_step} I will bring the next thing when someone needs you. # beat:clear
+ [What have you noticed?] -> noticed
