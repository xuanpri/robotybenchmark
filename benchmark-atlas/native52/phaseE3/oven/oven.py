"""Oven R1. k is a synthetic thermal response, not a measured food constant."""
from math import exp
K=1.96
def height(u,t,collapse):
    # Intake valve vents during the first second. The dome then contracts.
    return .65+1.28*u-2.08*u*min(1.,t)*collapse
def process(dose,rate,t,collapse,feedback=True):
    initial=1-exp(-dose)
    boundary=1-exp(-dose-5*rate)
    loss=max(0.,height(initial,0,collapse)-height(boundary,5,collapse))
    residual=rate*max(.1,1-K*loss) if feedback else rate
    integrated=dose+rate*min(t,5)+residual*max(0,t-5)
    return 1-exp(-integrated)
def sample(a,p,t,feedback=True):
    return [process(max(0,12-x)*.35*v,v,t,p,feedback) for x,v,_ in a]
