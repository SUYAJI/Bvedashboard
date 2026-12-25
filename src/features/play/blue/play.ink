// What Blue says while someone plays. The page says where things have got to by naming a knot, and
// sets these variables first. Every knot is one thing Blue says, and most can be asked why.
VAR a = ""
VAR b = ""
VAR c = ""
VAR thing = ""
VAR other = ""
VAR n = 0
VAR m = 0
VAR sum = ""

-> DONE

// ---------- Cooperation Builder ----------

=== coop_start ===
This is your pod on a Saturday. Everyone here is short of something, and nobody has said it out loud.
-> DONE

=== coop_open ===
Now you can see it. Draw a line from someone who has a thing to someone who needs it.
+ [Why?] A match only happens once both halves are said. That is all Blue Voice does first: it gets the two halves said in the same room. -> DONE

=== coop_yes ===
{ cycle:
- {a} will do the {thing}. {b} had stopped asking.
- That is {b}’s {thing} sorted, and {a} only had to be asked.
- {a} says yes. It turns out {a} walks past {b}’s door every day.
}
-> DONE

=== coop_no ===
{a} can do {thing}, and {b} is looking for {other}. Not those two.
-> DONE

=== coop_enough ===
Three introductions. Now take your hands off and watch what they do with them.
+ [Why stop at three?] Because a pod that needs you for every introduction is only as big as your week. Three is enough to find out if it runs without you. -> DONE

=== coop_watch ===
Nobody is telling them to do anything now.
-> DONE

=== coop_spread ===
{b} was helped, so {b} went and found {a}.
-> DONE

=== coop_done ===
You made three. They made {sum} more, and none of those went through you.
+ [Why did they?] Being helped is what makes people look for someone to help. In a pod of twelve you can see who that is. -> DONE

// ---------- Local Economy ----------

=== town_start ===
You have $100 for groceries this week. The chain store out by the highway has everything.
-> DONE

=== town_gone ===
By Monday $86 had left town. $14 stayed, as somebody’s wages.
+ [Where did it go?] To the head office, the suppliers it chose and its shareholders. None of them shop here. -> DONE

=== town_draw ===
Same $100, another way. Draw where you spend it, then draw where they spend it after you.
+ [How does it work?] Each place needs about a fifth of what it takes in for things nobody here makes. The rest goes wherever you draw it. If you draw nothing, all of it leaves. -> DONE

=== town_you ===
You buy {thing} from {b} now. Where does {b} spend it?
-> DONE

=== town_buys ===
{a} now buys {thing} from {b}.
-> DONE

=== town_ready ===
That will do to start with. Your $100 will follow the lines you drew.
-> DONE

=== town_ends ===
It did {sum} of work, then stopped at {a}, which buys everything from out of town. Who nearby could they buy from?
+ [Why does that matter?] The same bill can pay the farm, then the mechanic, then lunch. It only stops working here when it has nowhere here to go. -> DONE

=== town_loops ===
Your $100 did {sum} of work and changed hands {n} times. It kept coming back round.
+ [Why so much?] Because you drew a loop. Every time round it loses a fifth, and the rest pays someone again. -> DONE

=== town_done ===
At the chain, $14 of it stayed. In your town the same $100 paid {sum} of wages, food and repairs.
-> DONE

// ---------- Blueprint DNA ----------

=== gift_start ===
There is something people come to you for. You may not think of it as a gift, because it is easy for you.
-> DONE

=== gift_pick ===
Here are six ways people hold a pod together. Take the two or three that are already yours.
+ [What if I am not sure?] Think of the last person who thanked you, and what it was for. -> DONE

=== gift_one ===
{a}. {thing} Now take another.
-> DONE

=== gift_two ===
{a} and {b}. You can stop there, or take one more.
-> DONE

=== gift_three ===
{thing} That makes three, which is as many as anyone can carry.
-> DONE

=== gift_role ===
Put together, that is {sum}. {thing}
+ [Why two gifts?] Plenty of people share one gift. Not many share the same two, so the pair tells a pod more about what it would get from you. -> DONE

=== gift_pod ===
{ n:
- 0: This is your pod. Until now nobody in it brought what a {a} brings.
- 1: This is your pod. Only {c} was a {a}. Now there are two of you.
- else: This is your pod. {sum} of them are {a}s too, so the {b} in you is what is new.
}
+ [Why does it matter who else is here?] A pod of twelve with the same gift gets one thing done very well. Your Blueprint is mostly useful next to other people’s. -> DONE

=== gift_done ===
From here on I will word things for {sum}. You can change your mind whenever you like.
-> DONE

// ---------- Value Distribution ----------

=== value_start ===
The Open Kitchen finished its first season $10,000 ahead. All of it has to go somewhere.
-> DONE

=== value_usual ===
That is how it usually goes. Half to growth, and two of the four get less than they need to stay alive.
+ [What do the rings mean?] The least each one needs to get through next season. Below its ring, something that worked this year stops. -> DONE

=== value_pour ===
Your turn. Press and hold on a ring to pour into it. The dark mark is the least it needs.
+ [What do the rings mean?] The least each one needs to get through next season. Below its ring, something that worked this year stops. -> DONE

=== value_short ===
All of it is poured, and {a} is still under its ring. Take some back from somewhere.
-> DONE

=== value_again ===
Take your time. It is only decided once people sign it.
-> DONE

=== value_change ===
You can move anything. The people who held out look after different parts of the place.
+ [What are they after?] Mostly a little more than the least, enough to plan the season instead of only getting through it. -> DONE

=== value_ready ===
Every ring is covered. It is still only your idea, though. Twelve people have a say in it.
+ [Why ask them?] They made the money. A split people signed is one they will also defend when somebody complains. -> DONE

=== value_asking ===
They are reading it.
-> DONE

=== value_held ===
{n} of 12 signed. That is enough to pass, but {a} held out.
+ [Is enough not enough?] It passes either way. Whoever held out still has to live with it, and they are usually pointing at something. -> DONE

=== value_failed ===
{n} of 12 signed. It needs eight. {a} would like a word about it.
-> DONE

=== value_done ===
{ n >= 12:
Twelve of twelve. Nobody got everything, and nobody went without.
- else:
Passed, with {n} of 12. Everyone is over their ring.
}
-> DONE
